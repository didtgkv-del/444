import { Navigation } from "@/components/Navigation";
import { useLeaderboard, useFollowUser } from "@/hooks/use-onms";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Trophy, Users, Star } from "lucide-react";
import { motion } from "framer-motion";

export default function Leaderboard() {
  const { data: users, isLoading } = useLeaderboard();
  const { mutate: follow } = useFollowUser();

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      <Navigation />
      
      <main className="flex-1 max-w-5xl mx-auto p-4 lg:p-8">
        <header className="mb-12 text-center">
          <h1 className="text-4xl font-bold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-yellow-400 via-orange-500 to-red-500 inline-block">
            Global Rankings
          </h1>
          <p className="text-muted-foreground">The top developers contributing to the ecosystem.</p>
        </header>

        <div className="grid gap-4">
          {isLoading ? (
            <div className="text-center py-20">Loading rankings...</div>
          ) : (
            users?.map((user, index) => (
              <motion.div
                key={user.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className="flex items-center gap-6 p-6 border-white/5 bg-card/40 hover:bg-card/60 transition-colors backdrop-blur-sm group">
                  <div className="flex items-center justify-center w-12 text-2xl font-bold font-mono text-muted-foreground">
                    {index === 0 ? <Trophy className="text-yellow-500 w-8 h-8" /> : 
                     index === 1 ? <Trophy className="text-gray-400 w-7 h-7" /> :
                     index === 2 ? <Trophy className="text-amber-700 w-6 h-6" /> :
                     `#${index + 1}`}
                  </div>

                  <div className="w-16 h-16 rounded-2xl bg-secondary overflow-hidden border-2 border-white/10 group-hover:border-primary/50 transition-colors">
                    <img 
                      src={user.avatar || `https://api.dicebear.com/9.x/avataaars/svg?seed=${user.username}`} 
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3">
                      <h3 className="font-bold text-xl text-white group-hover:text-primary transition-colors">
                        {user.username}
                      </h3>
                    </div>
                    <p className="text-sm text-muted-foreground truncate max-w-md">{user.bio || "No bio yet."}</p>
                  </div>

                  <div className="flex items-center gap-8 text-sm">
                    <div className="text-center">
                      <p className="font-bold text-white text-lg">{user.followersCount}</p>
                      <p className="text-muted-foreground text-xs uppercase tracking-wider">Followers</p>
                    </div>
                    <Button 
                      variant="outline" 
                      onClick={() => follow(user.id)}
                      className="border-primary/20 hover:bg-primary/10 hover:text-primary hover:border-primary/50"
                    >
                      Follow
                    </Button>
                  </div>
                </Card>
              </motion.div>
            ))
          )}
        </div>
      </main>
    </div>
  );
}
