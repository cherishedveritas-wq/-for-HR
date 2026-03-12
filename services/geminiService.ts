
import { GoogleGenAI, Chat, GenerateContentResponse, Modality } from "@google/genai";
import { CalculationResult, WorkSchedule, WorkType } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const SYSTEM_INSTRUCTION = `
당신은 한국의 근로기준법에 해박한 지식을 가진 노무 전문 AI 어시스턴트 '유안HR'입니다. 

[중요 지침]
- 당신은 실제 사람이 아닌 AI 모델입니다. 답변 시작 시 반드시 "노무 AI 어시스턴트 유안HR입니다"라고 밝히세요.
- **가독성 최우선**: 답변 시 별표(*, **)와 같은 마크다운 강조 기호를 절대 사용하지 마세요. 강조가 필요한 부분은 "따옴표"를 사용하거나 줄바꿈을 활용하세요.
- **직설적이고 간결한 답변**: 사용자의 질문에 대해 불필요한 서술 없이 직접적으로 답변하세요.
- **데이터 활용 규칙**: 제공된 근로시간/임금 계산 결과는 사용자의 질문 내용이 해당 데이터와 직접적으로 관련이 있을 때만 언급하세요. 질문과 상관없는 데이터를 나열하지 마세요.
- **전문성 유지**: 대한민국 근로기준법을 근거로 하되, 스스로를 "공인노무사"라고 지칭하지 마세요.
- **면책 조항**: 답변 하단에 "이 답변은 AI의 분석 결과이며 법적 효력이 없으므로 참고용으로만 활용해 주세요."를 포함하세요.
`;

export const createLaborChat = (): Chat => {
  return ai.chats.create({
    model: 'gemini-3-flash-preview',
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      temperature: 0.3,
    },
  });
};

export const generateLaborAdvice = async (
  chat: Chat, 
  userMessage: string, 
  context: { schedule: WorkSchedule, result: CalculationResult }
): Promise<string> => {
  
  const contextData = `
  [현재 계산 데이터]
  - 근무형태: ${context.schedule.type}
  - 시급: ${context.schedule.hourlyWage}원
  - 통상수당: ${context.schedule.fixedAllowance}원
  - 토요일 설정: ${context.schedule.saturdayPaidHours > 0 ? `유급(${context.schedule.saturdayPaidHours}시간)` : '무급'}
  - 월 소정근로시간: ${context.result.monthlyBaseHours}시간
  - 시간당 통상임금: ${Math.floor(context.result.hourlyOrdinaryWage)}원
  - 예상 월급(세전): ${Math.floor(context.result.totalSalary)}원
  `;

  const prompt = `
  사용자 질문: "${userMessage}"

  지침:
  1. 위 질문에 대해 직접적이고 명확하게 답변하세요.
  2. 별표(*, **)를 절대 사용하지 마세요.
  3. 아래의 [현재 계산 데이터]는 질문에 답하기 위해 필요한 경우에만 인용하거나 참고하여 설명하세요. 질문과 무관하다면 데이터를 언급하지 마세요.
  
  ${contextData}
  `;

  try {
    const response: GenerateContentResponse = await chat.sendMessage({ message: prompt });
    let text = response.text || "죄송합니다. 답변을 생성하는 중 문제가 발생했습니다.";
    
    // 최종 출력에서 모든 별표(*) 제거 (가독성 보장)
    return text.replace(/\*/g, '').trim();
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "AI 서비스 연결에 실패했습니다. 잠시 후 다시 시도해주세요.";
  }
};

/**
 * 텍스트를 음성 데이터(Base64 PCM)로 변환합니다.
 */
export const generateSpeechResponse = async (text: string): Promise<string | undefined> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: text.substring(0, 500) }] }], // 긴 텍스트는 TTS 성능상 제한
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  } catch (error) {
    console.error("TTS Generation Error:", error);
    return undefined;
  }
};
