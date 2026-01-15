import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertPostSchema, InsertPost } from "@shared/schema";
import { useCreatePost } from "@/hooks/use-onms";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Image, FileText, Code2, Send } from "lucide-react";
import { motion } from "framer-motion";

export function CreatePost() {
  const { mutate, isPending } = useCreatePost();
  const [type, setType] = useState<"text" | "file" | "project">("text");

  const form = useForm<InsertPost>({
    resolver: zodResolver(insertPostSchema),
    defaultValues: {
      type: "text",
      content: "",
      projectTitle: "",
      projectDescription: "",
      fileUrl: "",
    }
  });

  const onSubmit = (data: InsertPost) => {
    mutate({ ...data, type }, {
      onSuccess: () => form.reset()
    });
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-8"
    >
      <Card className="p-6 border-white/5 bg-card/60 backdrop-blur-md">
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <Textarea 
            placeholder="What are you building today?" 
            className="min-h-[100px] bg-white/5 border-white/10 focus:border-primary/50 text-lg resize-none placeholder:text-muted-foreground/50 rounded-xl"
            {...form.register("content")}
          />

          <Tabs value={type} onValueChange={(v) => setType(v as any)} className="w-full">
            <TabsList className="bg-black/20 p-1 border border-white/5">
              <TabsTrigger value="text" className="gap-2"><FileText className="w-4 h-4"/> Status</TabsTrigger>
              <TabsTrigger value="file" className="gap-2"><Image className="w-4 h-4"/> File</TabsTrigger>
              <TabsTrigger value="project" className="gap-2"><Code2 className="w-4 h-4"/> Project</TabsTrigger>
            </TabsList>

            <TabsContent value="file" className="mt-4 animate-in fade-in slide-in-from-top-2">
              <Input 
                placeholder="File URL (e.g. Dropbox, Google Drive)" 
                className="bg-white/5 border-white/10"
                {...form.register("fileUrl")}
              />
            </TabsContent>

            <TabsContent value="project" className="space-y-3 mt-4 animate-in fade-in slide-in-from-top-2">
              <Input 
                placeholder="Project Title" 
                className="bg-white/5 border-white/10"
                {...form.register("projectTitle")}
              />
              <Input 
                placeholder="Project Description (short pitch)" 
                className="bg-white/5 border-white/10"
                {...form.register("projectDescription")}
              />
              <Input 
                placeholder="Project/Demo URL" 
                className="bg-white/5 border-white/10"
                {...form.register("fileUrl")}
              />
            </TabsContent>
          </Tabs>

          <div className="flex justify-end pt-2">
            <Button 
              type="submit" 
              disabled={isPending}
              className="px-8 rounded-full font-bold bg-primary text-primary-foreground hover:bg-primary/90 shadow-[0_0_20px_rgba(45,212,191,0.3)] hover:shadow-[0_0_30px_rgba(45,212,191,0.5)] transition-all"
            >
              {isPending ? "Posting..." : (
                <>
                  Post Update <Send className="w-4 h-4 ml-2" />
                </>
              )}
            </Button>
          </div>
        </form>
      </Card>
    </motion.div>
  );
}
