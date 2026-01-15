import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { api } from "@shared/routes";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useLocation, Redirect } from "wouter";
import { Loader2, Code2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

type ProgrammingLanguage = {
  id: number;
  name: string;
  icon: string;
  color: string;
};

export default function SelectLanguage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [selectedLanguage, setSelectedLanguage] = useState<number | null>(null);

  if (!user) {
    return <Redirect to="/auth" />;
  }

  if (!user.emailVerified) {
    return <Redirect to="/verify-otp" />;
  }

  const { data: languages, isLoading } = useQuery({
    queryKey: [api.languages.list.path],
    queryFn: async () => {
      const res = await fetch(api.languages.list.path);
      if (!res.ok) throw new Error("Failed to fetch languages");
      return api.languages.list.responses[200].parse(await res.json()) as ProgrammingLanguage[];
    },
  });

  const handleSelectLanguage = (languageId: number) => {
    setSelectedLanguage(languageId);
    setLocation(`/quiz/${languageId}`);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 lg:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Code2 className="w-10 h-10 text-primary" />
            <h1 className="text-4xl font-bold text-white">Choose Your Language</h1>
          </div>
          <p className="text-muted-foreground text-lg">
            Select a programming language to take a quiz and earn a badge
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {languages?.map((lang) => (
            <Card
              key={lang.id}
              className="p-6 border-white/10 bg-card/50 backdrop-blur-xl hover:border-primary/50 transition-all cursor-pointer group"
              onClick={() => handleSelectLanguage(lang.id)}
            >
              <div className="text-center">
                <div
                  className="text-5xl mb-4 group-hover:scale-110 transition-transform"
                  style={{ color: lang.color }}
                >
                  {lang.icon}
                </div>
                <h3 className="text-lg font-bold text-white mb-2">{lang.name}</h3>
                <Button
                  className="w-full bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20"
                  variant="outline"
                >
                  Take Quiz
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
