import { Navigation } from "@/components/Navigation";
import { CreatePost } from "@/components/CreatePost";
import { PostCard } from "@/components/PostCard";
import { usePosts, useLeaderboard } from "@/hooks/use-onms";
import { Loader2, TrendingUp, Trophy } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Link } from "wouter";

export default function Home() {
  const { data: posts, isLoading: postsLoading } = usePosts();
  const { data: leaders } = useLeaderboard();

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      <Navigation />
      
      <main className="flex-1 w-full max-w-[1200px] mx-auto flex flex-col lg:flex-row">
        {/* Main Feed */}
        <div className="flex-1 p-4 lg:p-8 min-w-0">
          <header className="mb-8 lg:hidden">
            <h1 className="text-2xl font-bold">Home Feed</h1>
          </header>

          <CreatePost />

          <div className="space-y-6">
            {postsLoading ? (
              <div className="flex justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : posts?.length === 0 ? (
              <div className="text-center py-20 text-muted-foreground">
                <p>No posts yet. Be the first to share something!</p>
              </div>
            ) : (
              posts?.map((post) => (
                <PostCard key={post.id} post={post} />
              ))
            )}
          </div>
        </div>

        {/* Right Sidebar */}
        <aside className="hidden xl:block w-80 p-8 sticky top-0 h-screen overflow-y-auto border-l border-white/5">
          <div className="mb-8">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Trophy className="text-yellow-500 w-5 h-5" />
              Top Developers
            </h2>
            <div className="space-y-4">
              {leaders?.slice(0, 5).map((user, idx) => (
                <Link key={user.id} href={`/profile/${user.username}`}>
                  <Card className="p-3 border-white/5 bg-card/40 hover:bg-card/80 transition-colors cursor-pointer group">
                    <div className="flex items-center gap-3">
                      <div className="font-mono text-muted-foreground w-4 text-center text-sm font-bold">
                        {idx + 1}
                      </div>
                      <div className="w-8 h-8 rounded-full bg-secondary overflow-hidden">
                        <img 
                          src={user.avatar || `https://api.dicebear.com/9.x/avataaars/svg?seed=${user.username}`} 
                          className="w-full h-full"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-sm truncate group-hover:text-primary transition-colors">{user.username}</p>
                        <p className="text-xs text-muted-foreground">{user.followersCount} followers</p>
                      </div>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-gradient-to-br from-primary/20 to-blue-600/10 border border-primary/20">
            <TrendingUp className="w-8 h-8 text-primary mb-2" />
            <h3 className="font-bold text-white mb-1">ONMS Pro</h3>
            <p className="text-sm text-muted-foreground mb-3">
              Unlock analytics and pro tools.
            </p>
            <button className="text-sm font-bold text-primary hover:underline">
              Coming Soon
            </button>
          </div>
        </aside>
      </main>
    </div>
  );
}
