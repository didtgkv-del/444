import { Post, User } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";
import { Heart, MessageCircle, Share2, Download, ExternalLink, Code, ThumbsUp, Frown, Laugh } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useLikePost } from "@/hooks/use-onms";
import { api, buildUrl } from "@shared/routes";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { useState } from "react";
import { CommentSection } from "./CommentSection";

type PostWithAuthor = Post & { author: User; likesCount: number; isLiked: boolean; shareCount?: number };

export function PostCard({ post }: { post: PostWithAuthor }) {
  const { mutate: like, isPending } = useLikePost();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showComments, setShowComments] = useState(false);
  const [showReactions, setShowReactions] = useState(false);

  const { data: reactions } = useQuery({
    queryKey: [api.reactions.get.path, post.id],
    queryFn: async () => {
      const url = buildUrl(api.reactions.get.path, { id: post.id });
      const res = await fetch(url);
      if (!res.ok) return null;
      return api.reactions.get.responses[200].parse(await res.json());
    },
  });

  const reactionMutation = useMutation({
    mutationFn: async (type: string) => {
      const res = await fetch(api.reactions.toggle.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postId: post.id, type }),
      });
      if (!res.ok) throw new Error("Failed to toggle reaction");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.reactions.get.path, post.id] });
    },
  });

  const shareMutation = useMutation({
    mutationFn: async () => {
      const url = buildUrl(api.posts.share.path, { id: post.id });
      const res = await fetch(url, { method: "POST" });
      if (!res.ok) throw new Error("Failed to share");
    },
    onSuccess: () => {
      const shareUrl = `${window.location.origin}/post/${post.id}`;
      navigator.clipboard.writeText(shareUrl);
      toast({ title: "Link copied to clipboard!" });
      queryClient.invalidateQueries({ queryKey: [api.posts.list.path] });
    },
  });

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: post.projectTitle || "Check this out",
        text: post.content,
        url: `${window.location.origin}/post/${post.id}`,
      }).catch(() => {
        shareMutation.mutate();
      });
    } else {
      shareMutation.mutate();
    }
  };

  const isProject = post.type === "project";
  const isFile = post.type === "file";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card className="p-0 border-white/5 bg-card/40 backdrop-blur-sm overflow-hidden hover:border-primary/20 transition-colors">
        <div className="p-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-full bg-secondary overflow-hidden border border-white/10 shrink-0">
              <img 
                src={post.author.avatar || `https://api.dicebear.com/9.x/avataaars/svg?seed=${post.author.username}`} 
                alt={post.author.username}
                className="w-full h-full object-cover" 
              />
            </div>
            
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline gap-2 mb-1">
                <span className="font-bold text-base hover:text-primary cursor-pointer transition-colors">
                  {post.author.username}
                </span>
                <span className="text-xs text-muted-foreground font-mono">
                  {formatDistanceToNow(new Date(post.createdAt || new Date()), { addSuffix: true })}
                </span>
                {post.author.rank < 10 && post.author.rank > 0 && (
                  <span className="ml-auto px-2 py-0.5 rounded-full bg-yellow-500/10 text-yellow-500 text-[10px] font-bold border border-yellow-500/20">
                    TOP {post.author.rank}
                  </span>
                )}
              </div>

              <div className="text-base leading-relaxed text-gray-300 mb-4 whitespace-pre-wrap">
                {post.content}
              </div>

              {/* Project Card */}
              {isProject && (
                <div className="mb-4 rounded-xl border border-white/10 bg-white/5 overflow-hidden">
                  <div className="p-4 bg-gradient-to-br from-primary/10 to-transparent">
                    <div className="flex items-center gap-2 mb-2">
                      <Code className="w-5 h-5 text-primary" />
                      <h3 className="font-bold text-lg text-white">{post.projectTitle}</h3>
                    </div>
                    <p className="text-sm text-muted-foreground mb-4">{post.projectDescription}</p>
                    {post.fileUrl && (
                      <Button size="sm" variant="secondary" className="gap-2" asChild>
                        <a href={post.fileUrl} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="w-4 h-4" />
                          View Project
                        </a>
                      </Button>
                    )}
                  </div>
                </div>
              )}

              {/* File Attachment */}
              {isFile && post.fileUrl && (
                <div className="mb-4 p-3 rounded-lg border border-dashed border-white/20 bg-white/5 flex items-center gap-3 group hover:border-primary/50 hover:bg-primary/5 transition-all cursor-pointer">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
                    <Download className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">Attached File</p>
                    <p className="text-xs text-muted-foreground">Click to download</p>
                  </div>
                  <Button variant="ghost" size="icon" asChild>
                     <a href={post.fileUrl} target="_blank" rel="noopener noreferrer">
                      <Download className="w-4 h-4" />
                     </a>
                  </Button>
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center gap-6 mt-4 pt-4 border-t border-white/5">
                {/* Reactions Popover */}
                <Popover open={showReactions} onOpenChange={setShowReactions}>
                  <PopoverTrigger asChild>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="gap-2 px-0 hover:bg-transparent text-muted-foreground hover:text-pink-500"
                    >
                      <Heart className="w-5 h-5" />
                      <span>{reactions ? Object.values(reactions).reduce((a, b) => (typeof b === 'number' ? a + b : a), 0) : post.likesCount}</span>
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-2" align="start">
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          reactionMutation.mutate("like");
                          setShowReactions(false);
                        }}
                        className="gap-1"
                      >
                        <ThumbsUp className="w-4 h-4" />
                        {reactions?.like || 0}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          reactionMutation.mutate("love");
                          setShowReactions(false);
                        }}
                        className="gap-1"
                      >
                        <Heart className="w-4 h-4" />
                        {reactions?.love || 0}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          reactionMutation.mutate("sad");
                          setShowReactions(false);
                        }}
                        className="gap-1"
                      >
                        <Frown className="w-4 h-4" />
                        {reactions?.sad || 0}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          reactionMutation.mutate("haha");
                          setShowReactions(false);
                        }}
                        className="gap-1"
                      >
                        <Laugh className="w-4 h-4" />
                        {reactions?.haha || 0}
                      </Button>
                    </div>
                  </PopoverContent>
                </Popover>

                <Button 
                  variant="ghost" 
                  size="sm" 
                  className={cn(
                    "gap-2 px-0 hover:bg-transparent transition-colors",
                    showComments ? "text-blue-400" : "text-muted-foreground hover:text-blue-400"
                  )}
                  onClick={() => setShowComments(!showComments)}
                >
                  <MessageCircle className="w-5 h-5" />
                  <span>Comments</span>
                </Button>

                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="gap-2 px-0 hover:bg-transparent text-muted-foreground hover:text-green-400 ml-auto"
                  onClick={handleShare}
                  disabled={shareMutation.isPending}
                >
                  <Share2 className="w-5 h-5" />
                  {post.shareCount ? <span>{post.shareCount}</span> : null}
                </Button>
              </div>

              {/* Comments Section */}
              {showComments && (
                <div className="mt-4 pt-4 border-t border-white/5">
                  <CommentSection postId={post.id} />
                </div>
              )}
            </div>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}
