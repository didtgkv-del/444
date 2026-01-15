import { useState, useEffect, useRef } from "react";
import { useRoute } from "wouter";
import { Navigation } from "@/components/Navigation";
import { PostCard } from "@/components/PostCard";
import { useUserProfile, useFollowUser, usePosts, useUpdateProfile } from "@/hooks/use-onms";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Calendar, Users, Upload, Award } from "lucide-react";
import { format } from "date-fns";
import { useAuth } from "@/hooks/use-auth";
import { api } from "@shared/routes";
import { useQuery } from "@tanstack/react-query";
import { OnlineStatus } from "@/components/OnlineStatus";

export default function Profile() {
  const [, params] = useRoute("/profile/:username");
  const username = params?.username || "";
  const { user: currentUser } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [newName, setNewName] = useState("");
  const [newBio, setNewBio] = useState("");
  const [newAvatar, setNewAvatar] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isOwnProfile = currentUser?.username === username;
  
  const { data: user, isLoading: userLoading } = useUserProfile(username);
  const { data: allPosts } = usePosts();
  const { mutate: follow } = useFollowUser();
  const { mutate: updateProfile, isPending: isUpdating } = useUpdateProfile();
  
  // Note: Badges are currently only shown for own profile
  // In the future, we can add an endpoint to get badges for any user
  const { data: badges } = useQuery({
    queryKey: [api.badges.getUserBadges.path],
    queryFn: async () => {
      const res = await fetch(api.badges.getUserBadges.path);
      if (!res.ok) return [];
      return api.badges.getUserBadges.responses[200].parse(await res.json());
    },
    enabled: !!user && isOwnProfile,
  });

  useEffect(() => {
    if (user) {
      setNewName(user.username);
      setNewBio(user.bio || "");
      setNewAvatar(user.avatar || "");
    }
  }, [user]);

  const handleSave = () => {
    updateProfile({
      username: newName,
      bio: newBio,
      avatar: newAvatar,
    });
    setIsEditing(false);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Convert to base64
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      setNewAvatar(base64String);
    };
    reader.readAsDataURL(file);
  };

  const userPosts = allPosts?.filter(p => p.author.username === username) || [];

  if (userLoading) return <div className="min-h-screen bg-background flex items-center justify-center">Loading...</div>;
  if (!user) return <div className="min-h-screen bg-background flex items-center justify-center">User not found</div>;

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      <Navigation />
      
      <main className="flex-1 w-full max-w-[1000px] mx-auto p-4 lg:p-8">
        {/* Banner */}
        <div className="h-48 rounded-3xl bg-gradient-to-r from-primary/20 via-blue-600/10 to-purple-600/10 border border-white/5 mb-20 relative overflow-hidden">
            <div className="absolute inset-0 bg-[url('/grid-pattern.svg')] opacity-30" />
        </div>

        {/* Profile Info */}
        <div className="px-4 -mt-32 relative mb-8">
          <div className="flex flex-col md:flex-row items-end gap-6 mb-6">
            <div className="relative group">
              <div className="w-40 h-40 rounded-3xl bg-background border-4 border-background overflow-hidden shadow-2xl relative">
                <img 
                  src={user.avatar || `https://api.dicebear.com/9.x/avataaars/svg?seed=${user.username}`} 
                  className="w-full h-full object-cover"
                />
                <OnlineStatus userId={user.id} className="absolute bottom-2 right-2" />
              </div>
              {isEditing && isOwnProfile && (
                <div className="absolute inset-0 bg-black/50 rounded-3xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                  onClick={() => fileInputRef.current?.click()}>
                  <Upload className="w-8 h-8 text-white" />
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileUpload}
              />
            </div>
            
            <div className="flex-1 pb-2">
              {isEditing && isOwnProfile ? (
                <>
                  <Input
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Enter new name"
                    className="mb-2"
                  />
                  <Textarea
                    value={newBio}
                    onChange={(e) => setNewBio(e.target.value)}
                    placeholder="Enter your bio"
                    className="mb-2"
                  />
                  <Input
                    value={newAvatar}
                    onChange={(e) => setNewAvatar(e.target.value)}
                    placeholder="Or enter avatar URL"
                    className="mb-2"
                  />
                  <div className="flex gap-2">
                    <Button onClick={handleSave} disabled={isUpdating} className="bg-primary text-primary-foreground font-bold rounded-full px-8">
                      {isUpdating ? "Saving..." : "Save"}
                    </Button>
                    <Button onClick={() => setIsEditing(false)} className="bg-muted text-muted-foreground font-bold rounded-full px-8">
                      Cancel
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <h1 className="text-3xl font-bold text-white mb-1">{user.username}</h1>
                  {isOwnProfile && (
                    <Button onClick={() => setIsEditing(true)} className="bg-primary text-primary-foreground font-bold rounded-full px-8">
                      Edit Profile
                    </Button>
                  )}
                </>
              )}
            </div>

            {!isOwnProfile && (
              <div className="flex gap-3 pb-2">
                <Button onClick={() => follow(user.id)} className="bg-primary text-primary-foreground font-bold rounded-full px-8">
                  Follow
                </Button>
              </div>
            )}
          </div>

          <p className="text-lg text-gray-300 max-w-2xl mb-6">
            {user.bio || "No bio provided yet."}
          </p>

          {/* Badges */}
          {isOwnProfile && badges && badges.length > 0 && (
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-3">
                <Award className="w-5 h-5 text-primary" />
                <h3 className="text-lg font-bold text-white">Badges</h3>
              </div>
              <div className="flex flex-wrap gap-3">
                {badges.map((badge: any) => (
                  <Badge
                    key={badge.id}
                    className="text-lg px-4 py-2"
                    style={{ backgroundColor: badge.color + "20", color: badge.color, borderColor: badge.color }}
                  >
                    <span className="mr-2">{badge.icon}</span>
                    {badge.name}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-6 text-sm text-muted-foreground border-b border-white/5 pb-8">
             <div className="flex items-center gap-2">
               <Users className="w-4 h-4" />
               <span className="text-white font-bold">{user.followersCount}</span> followers
             </div>
             <div className="flex items-center gap-2">
               <span className="text-white font-bold">{user.followingCount}</span> following
             </div>
             <div className="flex items-center gap-2">
               <Calendar className="w-4 h-4" />
               Joined {user.createdAt ? format(new Date(user.createdAt), "MMMM yyyy") : "Recently"}
             </div>
          </div>
        </div>

        {/* Content Tabs */}
        <Tabs defaultValue="posts" className="w-full">
          <TabsList className="bg-transparent border-b border-white/5 w-full justify-start rounded-none h-auto p-0 mb-8">
            <TabsTrigger value="posts" className="px-6 py-4 rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent text-muted-foreground data-[state=active]:text-white">
              Posts
            </TabsTrigger>
            <TabsTrigger value="projects" className="px-6 py-4 rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent text-muted-foreground data-[state=active]:text-white">
              Projects
            </TabsTrigger>
          </TabsList>

          <TabsContent value="posts" className="space-y-6">
            {userPosts.length === 0 ? (
              <div className="text-center py-20 text-muted-foreground">No posts yet</div>
            ) : (
              userPosts.map(post => <PostCard key={post.id} post={post} />)
            )}
          </TabsContent>
          
          <TabsContent value="projects">
             <div className="text-center py-20 text-muted-foreground">
               Project showcase coming soon.
             </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
