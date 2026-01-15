import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { api, buildUrl } from "@shared/routes";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useLocation, useRoute, Redirect } from "wouter";
import { Loader2, CheckCircle2, XCircle } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

type QuizQuestion = {
  id: number;
  question: string;
  options: string[];
  correctAnswer: number;
};

export default function Quiz() {
  const { user } = useAuth();
  const [, params] = useRoute("/quiz/:languageId");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const languageId = params ? Number(params.languageId) : null;
  
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [quizResult, setQuizResult] = useState<{ score: number; passed: boolean; badgeEarned: boolean } | null>(null);

  if (!user) {
    return <Redirect to="/auth" />;
  }

  if (!languageId) {
    return <Redirect to="/select-language" />;
  }

  const { data: questions, isLoading } = useQuery({
    queryKey: [api.languages.getQuestions.path, languageId],
    queryFn: async () => {
      const url = buildUrl(api.languages.getQuestions.path, { id: languageId });
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch questions");
      return api.languages.getQuestions.responses[200].parse(await res.json()) as QuizQuestion[];
    },
    enabled: !!languageId,
  });

  const submitMutation = useMutation({
    mutationFn: async (answers: number[]) => {
      const res = await fetch(api.quiz.submit.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ languageId, answers }),
      });
      if (!res.ok) throw new Error("Failed to submit quiz");
      return api.quiz.submit.responses[200].parse(await res.json());
    },
    onSuccess: (result) => {
      setQuizResult(result);
      setShowResults(true);
      queryClient.invalidateQueries({ queryKey: [api.badges.getUserBadges.path] });
      
      if (result.passed) {
        toast({
          title: result.badgeEarned ? "🎉 Badge Earned!" : "Quiz Passed!",
          description: `You scored ${result.score}/6. ${result.badgeEarned ? "Check your profile to see your new badge!" : ""}`,
        });
      } else {
        toast({
          variant: "destructive",
          title: "Quiz Failed",
          description: `You scored ${result.score}/6. You need at least 4 correct answers to pass.`,
        });
      }
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to submit quiz",
      });
    },
  });

  const handleAnswer = (answerIndex: number) => {
    const newAnswers = [...answers];
    newAnswers[currentQuestion] = answerIndex;
    setAnswers(newAnswers);

    if (currentQuestion < (questions?.length || 0) - 1) {
      setTimeout(() => setCurrentQuestion(currentQuestion + 1), 300);
    } else {
      // Last question, submit
      submitMutation.mutate(newAnswers);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!questions || questions.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="p-8 text-center">
          <p className="text-muted-foreground">No questions available for this language.</p>
          <Button onClick={() => setLocation("/select-language")} className="mt-4">
            Go Back
          </Button>
        </Card>
      </div>
    );
  }

  if (showResults && quizResult) {
    return (
      <div className="min-h-screen bg-background p-4 lg:p-8 flex items-center justify-center">
        <Card className="w-full max-w-2xl p-8 border-white/10 bg-card/50 backdrop-blur-xl">
          <div className="text-center">
            {quizResult.passed ? (
              <CheckCircle2 className="w-20 h-20 text-green-500 mx-auto mb-4" />
            ) : (
              <XCircle className="w-20 h-20 text-red-500 mx-auto mb-4" />
            )}
            
            <h1 className="text-3xl font-bold text-white mb-4">
              {quizResult.passed ? "Congratulations!" : "Try Again"}
            </h1>
            
            <div className="text-6xl font-bold text-primary mb-4">
              {quizResult.score}/6
            </div>
            
            <p className="text-muted-foreground mb-6">
              {quizResult.passed
                ? quizResult.badgeEarned
                  ? "You earned a badge! Check your profile to see it."
                  : "You passed the quiz!"
                : "You need at least 4 correct answers to pass."}
            </p>

            <div className="flex gap-4 justify-center">
              <Button
                onClick={() => setLocation("/select-language")}
                variant="outline"
                className="bg-transparent"
              >
                Select Another Language
              </Button>
              <Button
                onClick={() => setLocation(`/profile/${user.username}`)}
                className="bg-primary text-primary-foreground"
              >
                View Profile
              </Button>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  const question = questions[currentQuestion];
  const progress = ((currentQuestion + 1) / questions.length) * 100;

  return (
    <div className="min-h-screen bg-background p-4 lg:p-8">
      <div className="max-w-3xl mx-auto">
        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex justify-between text-sm text-muted-foreground mb-2">
            <span>Question {currentQuestion + 1} of {questions.length}</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="w-full bg-secondary rounded-full h-2">
            <div
              className="bg-primary h-2 rounded-full transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <Card className="p-8 border-white/10 bg-card/50 backdrop-blur-xl">
          <h2 className="text-2xl font-bold text-white mb-6">{question.question}</h2>
          
          <div className="space-y-3">
            {question.options.map((option, index) => (
              <Button
                key={index}
                onClick={() => handleAnswer(index)}
                className="w-full justify-start h-auto p-4 text-left bg-secondary hover:bg-primary/20 border border-white/10"
                variant="outline"
              >
                <span className="font-semibold mr-3 text-primary">{String.fromCharCode(65 + index)}.</span>
                <span className="text-white">{option}</span>
              </Button>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
