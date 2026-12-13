import React from 'react';
import { ArrowRight, FileText } from 'lucide-react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import type {
  AnalysisResponse,
  ClientQuestion,
  ConfirmedRequirement,
  EditableBrief,
  MissingDecision,
  UnclearItem,
} from './shared/types.ts';
import { TopNav, type AppSection } from './components/TopNav.tsx';
import { LandingPage } from './components/LandingPage.tsx';
import { WorkspaceSection } from './components/WorkspaceSection.tsx';
import { AnalysisDashboard } from './components/AnalysisDashboard.tsx';
import { ProjectBriefEditor } from './components/ProjectBriefEditor.tsx';
import { ClientQuestionsSection } from './components/ClientQuestionsSection.tsx';
import { HowItWorksSection } from './components/HowItWorksSection.tsx';
import { LoginPage } from './components/LoginPage.tsx';
import { ClarificationCallSection } from './components/ClarificationCallSection.tsx';
import { auth, syncUserProfile } from './lib/firebase.ts';
import {
  EXAMPLE_CLIENT_REQUEST,
  rebuildBriefFromRequirements,
} from './utils/briefHelpers.ts';

function EmptyAnalysisNotice({ onGoWorkspace }: { onGoWorkspace: () => void }) {
  return (
    <section className="max-w-2xl mx-auto px-4 sm:px-6 py-20 text-center space-y-5">
      <div className="mx-auto w-12 h-12 rounded-[12px] bg-white border border-[#E8EEF7] flex items-center justify-center text-[#14213D] shadow-xs">
        <FileText className="w-6 h-6" />
      </div>
      <div className="space-y-2">
        <h1 className="text-xl font-bold text-[#14213D]">No analysed request yet</h1>
        <p className="text-sm text-[#64748B]">
          Paste a client request in the Workspace and run the analysis to inspect verified
          evidence, edit the project brief, and review prioritised client questions.
        </p>
      </div>
      <button
        type="button"
        onClick={onGoWorkspace}
        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#3563E9] hover:bg-[#2952CC] rounded-[10px] shadow-xs transition-colors"
      >
        Open Workspace
        <ArrowRight className="w-4 h-4" />
      </button>
    </section>
  );
}

export default function App() {
  const [activeSection, setActiveSection] = React.useState<AppSection>('home');
  const [previousSection, setPreviousSection] = React.useState<AppSection>('workspace');
  const [user, setUser] = React.useState<User | null>(null);
  const [authReady, setAuthReady] = React.useState(false);

  const [requestText, setRequestText] = React.useState('');
  const [analysis, setAnalysis] = React.useState<AnalysisResponse | null>(null);
  const [baselineBrief, setBaselineBrief] = React.useState<EditableBrief | null>(null);

  const [isAnalyzing, setIsAnalyzing] = React.useState(false);
  const [analysisError, setAnalysisError] = React.useState<string | null>(null);

  const [isRegeneratingQuestions, setIsRegeneratingQuestions] = React.useState(false);
  const [questionsError, setQuestionsError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        void syncUserProfile(nextUser).catch((err) => {
          console.error('Failed to sync user profile:', err);
        });
      }
    });
    return unsubscribe;
  }, []);

  const handleNavigate = (section: AppSection) => {
    if (section === 'login' && activeSection !== 'login') {
      setPreviousSection(activeSection);
    }
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error('Failed to sign out:', err);
    }
  };

  const handleTryExample = () => {
    setRequestText(EXAMPLE_CLIENT_REQUEST);
    setAnalysisError(null);
    handleNavigate('workspace');
  };

  const handleAnalyze = async (textToAnalyze: string) => {
    setIsAnalyzing(true);
    setAnalysisError(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestText: textToAnalyze }),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        const msg =
          payload && typeof payload.error === 'string'
            ? payload.error
            : 'Analysis is temporarily unavailable. Please try again.';
        setAnalysisError(msg);
        return;
      }

      const data = payload as AnalysisResponse;
      setAnalysis(data);
      setBaselineBrief(data.brief);
      setQuestionsError(null);
      handleNavigate('results');
    } catch {
      setAnalysisError(
        'Network error while reaching the analysis server. Please check your connection and retry.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleUpdateConfirmed = (items: ConfirmedRequirement[]) => {
    if (!analysis) return;
    const nextBrief = rebuildBriefFromRequirements(
      analysis.brief,
      items,
      analysis.unclear,
      analysis.missing
    );
    const verifiedConfirmedCount = items.filter(
      (c) => c.verification.overallStatus === 'verified' && c.verification.verified
    ).length;
    const humanReviewCount = items.filter(
      (c) => c.verification.overallStatus === 'requires_human_review' && !c.userAdded
    ).length;
    setAnalysis({
      ...analysis,
      confirmed: items,
      brief: nextBrief,
      verificationSummary: {
        ...analysis.verificationSummary,
        verifiedConfirmedCount,
        humanReviewCount,
      },
    });
  };

  const handleUpdateUnclear = (items: UnclearItem[]) => {
    if (!analysis) return;
    const nextBrief = rebuildBriefFromRequirements(
      analysis.brief,
      analysis.confirmed,
      items,
      analysis.missing
    );
    setAnalysis({ ...analysis, unclear: items, brief: nextBrief });
  };

  const handleUpdateMissing = (items: MissingDecision[]) => {
    if (!analysis) return;
    const nextBrief = rebuildBriefFromRequirements(
      analysis.brief,
      analysis.confirmed,
      analysis.unclear,
      items
    );
    setAnalysis({ ...analysis, missing: items, brief: nextBrief });
  };

  const handleSaveBrief = (updatedBrief: EditableBrief) => {
    if (!analysis) return;
    setAnalysis({ ...analysis, brief: updatedBrief });
  };

  const handleResetBrief = () => {
    if (!analysis || !baselineBrief) return;
    setAnalysis({ ...analysis, brief: baselineBrief });
  };

  const handleUpdateQuestions = (questions: ClientQuestion[]) => {
    if (!analysis) return;
    setAnalysis({ ...analysis, questions });
  };

  const handleRegenerateQuestions = async () => {
    if (!analysis) return;
    setIsRegeneratingQuestions(true);
    setQuestionsError(null);

    try {
      const response = await fetch('/api/questions/regenerate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceText: analysis.sourceText,
          confirmed: analysis.confirmed,
          unclear: analysis.unclear,
          missing: analysis.missing,
        }),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        const msg =
          payload && typeof payload.error === 'string'
            ? payload.error
            : 'Unable to regenerate questions. Please try again.';
        setQuestionsError(msg);
        return;
      }

      if (Array.isArray(payload?.questions)) {
        setAnalysis({ ...analysis, questions: payload.questions });
      }
    } catch {
      setQuestionsError(
        'Network error while regenerating questions. Please check your connection and retry.'
      );
    } finally {
      setIsRegeneratingQuestions(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FB] text-[#14213D]">
      <TopNav
        activeSection={activeSection}
        hasAnalysis={Boolean(analysis)}
        user={user}
        authReady={authReady}
        onNavigate={handleNavigate}
        onSignOut={() => void handleSignOut()}
      />

      <main className="flex-1">
        {activeSection === 'home' && (
          <LandingPage onNavigate={handleNavigate} onTryExample={handleTryExample} />
        )}

        {activeSection === 'workspace' && (
          <WorkspaceSection
            requestText={requestText}
            onChangeText={setRequestText}
            onAnalyze={handleAnalyze}
            isAnalyzing={isAnalyzing}
            error={analysisError}
            onClearError={() => setAnalysisError(null)}
          />
        )}

        {activeSection === 'results' &&
          (analysis ? (
            <AnalysisDashboard
              analysis={analysis}
              onUpdateConfirmed={handleUpdateConfirmed}
              onUpdateUnclear={handleUpdateUnclear}
              onUpdateMissing={handleUpdateMissing}
              onEditRequest={() => handleNavigate('workspace')}
              onGoToBrief={() => handleNavigate('brief')}
              onGoToQuestions={() => handleNavigate('questions')}
            />
          ) : (
            <EmptyAnalysisNotice onGoWorkspace={() => handleNavigate('workspace')} />
          ))}

        {activeSection === 'brief' &&
          (analysis && baselineBrief ? (
            <>
              <ProjectBriefEditor
                brief={analysis.brief}
                baselineBrief={baselineBrief}
                detectedContext={analysis.detectedContext}
                verificationSummary={analysis.verificationSummary}
                onSaveBrief={handleSaveBrief}
                onResetBrief={handleResetBrief}
              />
              <ClarificationCallSection
                analysis={analysis}
                defaultFreelancerContact={user?.displayName || user?.email || ''}
              />
            </>
          ) : (
            <EmptyAnalysisNotice onGoWorkspace={() => handleNavigate('workspace')} />
          ))}

        {activeSection === 'questions' &&
          (analysis ? (
            <>
              <ClientQuestionsSection
                questions={analysis.questions}
                onUpdateQuestions={handleUpdateQuestions}
                onRegenerateQuestions={handleRegenerateQuestions}
                isRegenerating={isRegeneratingQuestions}
                regenerateError={questionsError}
              />
              <ClarificationCallSection
                analysis={analysis}
                defaultFreelancerContact={user?.displayName || user?.email || ''}
              />
            </>
          ) : (
            <EmptyAnalysisNotice onGoWorkspace={() => handleNavigate('workspace')} />
          ))}

        {activeSection === 'how-it-works' && (
          <HowItWorksSection onNavigate={handleNavigate} />
        )}

        {activeSection === 'login' && (
          <LoginPage
            currentUser={user}
            onSuccess={() =>
              handleNavigate(previousSection === 'login' ? 'workspace' : previousSection)
            }
            onBack={() =>
              handleNavigate(previousSection === 'login' ? 'home' : previousSection)
            }
          />
        )}
      </main>

      <footer className="bg-white border-t border-[#E8EEF7] mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748B]">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[#14213D]">BriefReady</span>
            <span aria-hidden="true">·</span>
            <span>Clear Scope. Confident Start.</span>
          </div>
          <p className="text-center sm:text-right">
            Session-only processing · No database · Human review required before finalising
            scope
          </p>
        </div>
      </footer>
    </div>
  );
}
