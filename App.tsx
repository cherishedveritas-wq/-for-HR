import React, { useState, useEffect } from 'react';
import Calculator from './components/Calculator';
import AiAdvisor from './components/AiAdvisor';
import { WorkSchedule, CalculationResult } from './types';

const App: React.FC = () => {
  const [currentSchedule, setCurrentSchedule] = useState<WorkSchedule | null>(null);
  const [currentResult, setCurrentResult] = useState<CalculationResult | null>(null);

  // 첫 시작 시 스크롤을 최상단으로 이동 및 브라우저 복원 방지
  useEffect(() => {
    // 브라우저의 자동 스크롤 복원 기능을 수동으로 설정하여 페이지 로드 시 최상단 고정 보장
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    
    // 즉시 스크롤 수행
    window.scrollTo(0, 0);
    
    // 렌더링 사이클 완료 후 다시 한번 확실하게 최상단으로 이동
    const timeoutId = setTimeout(() => {
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: 'instant'
      });
    }, 10);
    
    return () => clearTimeout(timeoutId);
  }, []);

  const handleResultChange = (schedule: WorkSchedule, result: CalculationResult) => {
    setCurrentSchedule(schedule);
    setCurrentResult(result);
  };

  return (
    <div className="min-h-screen pb-12">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center">
            {/* 좌측 상단: 브랜드 표시 */}
            <div className="flex items-center space-x-3">
              <div className="bg-blue-600 text-white p-2 rounded-xl shadow-sm">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h1 className="text-xl font-bold text-slate-800 tracking-tight">
                근로시간 <span className="text-blue-600">마스터</span>
              </h1>
            </div>
          </div>
          
          {/* 우측 상단: 링크 복구 */}
          <div className="flex items-center space-x-4">
            <a 
              href="https://www.moel.go.kr/index.do" 
              target="_blank" 
              rel="noopener noreferrer"
              className="hidden sm:block text-xs font-semibold text-slate-400 hover:text-blue-600 transition-colors"
            >
              고용노동부
            </a>
            <div className="h-4 w-[1px] bg-slate-200 hidden sm:block"></div>
            <a 
              href="https://www.uanhr.com/" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-xs font-bold text-slate-700 hover:text-blue-600 transition-colors tracking-tight"
            >
              유안HR &rarr;
            </a>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 pt-8 space-y-8">
        
        {/* Intro */}
        <div className="text-center space-y-2 mb-8">
          <h2 className="text-3xl font-extrabold text-slate-900">
            복잡한 근로시간, <br className="md:hidden" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">
              한눈에 계산하세요
            </span>
          </h2>
          <p className="text-slate-500 max-w-2xl mx-auto text-sm sm:text-base">
            다양한 근무형태의 근로시간을 빠르고 쉽게 계산합니다.
            <br className="hidden md:inline" /> 궁금한 점은 노무 AI 어시스턴트 유안HR에게 물어보세요.
          </p>
        </div>

        {/* Calculator Section */}
        <section>
          <Calculator onResultChange={handleResultChange} />
        </section>

        {/* AI Section */}
        {currentSchedule && currentResult && (
          <section className="pt-8 border-t border-slate-200">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-1 space-y-4">
                <h3 className="text-xl font-bold text-slate-800">
                  유안HR에게 물어보기
                </h3>
                <p className="text-slate-600 text-sm leading-relaxed">
                  계산된 결과를 바탕으로 근로기준법 관련 질문을 해보세요.
                  사업장 규모나 계약 조건에 따라 실제 수당은 달라질 수 있습니다.
                </p>
                <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 text-[11px] text-blue-800 leading-relaxed">
                  <strong>안내:</strong> 본 서비스는 주식회사 유안HR의 근로 문화 개선을 위해 제공되는 전문 도구입니다. 
                  참고용으로만 사용하시고 정확한 법적 판단이 필요한 경우 사내 법무팀 또는 노무 법인과 상의하시기 바랍니다.
                </div>
              </div>
              <div className="lg:col-span-2">
                <AiAdvisor schedule={currentSchedule} result={currentResult} />
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="max-w-5xl mx-auto px-4 mt-20 text-center border-t border-slate-200 pt-8 pb-12">
        <div className="flex flex-col items-center space-y-3">
          <div className="flex items-center opacity-90">
             <span className="text-sm font-bold text-slate-700 tracking-tighter">주식회사 유안HR</span>
          </div>
          <div className="text-slate-400 text-[10px]">
            <p>&copy; {new Date().getFullYear()} 근로시간 마스터. All rights reserved.</p>
            <p className="mt-1 font-medium">Designed for Professional HR Management by Uan HR | Powered by Google Gemini API</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;