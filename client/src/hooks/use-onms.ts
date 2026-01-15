import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { InsertPost } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

// ===================== POSTS =====================

export function usePosts() {
  return useQuery({
    queryKey: [api.posts.list.path],
    queryFn: async () => {
      const res = await fetch(api.posts.list.path);
      if (!res.ok) throw new Error("Failed to fetch posts");
      return api.posts.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreatePost() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: InsertPost) => {
      // Omit userId as backend handles it from session
      const { userId, ...payload } = data as any; 
      
      const res = await fetch(api.posts.create.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      
      if (!res.ok) throw new Error("Failed to create post");
      return api.posts.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.posts.list.path] });
      toast({ title: "Post published successfully!" });
    },
    onError: (err) => {
      toast({ 
        variant: "destructive", 
        title: "Error creating post", 
        description: err.message 
      });
    },
  });
}

export function useLikePost() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.posts.like.path, { id });
      const res = await fetch(url, { method: "POST" });
      if (!res.ok) throw new Error("Failed to like post");
    },
    onSuccess: () => {
      // Invalidate posts to update like counts
      queryClient.invalidateQueries({ queryKey: [api.posts.list.path] });
    }
  });
}

// ===================== USERS =====================

export function useUserProfile(username: string) {
  return useQuery({
    queryKey: [api.users.get.path, username],
    queryFn: async () => {
      const url = buildUrl(api.users.get.path, { username });
      const res = await fetch(url);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch user");
      return api.users.get.responses[200].parse(await res.json());
    },
    enabled: !!username,
  });
}

export function useLeaderboard() {
  return useQuery({
    queryKey: [api.users.leaderboard.path],
    queryFn: async () => {
      const res = await fetch(api.users.leaderboard.path);
      if (!res.ok) throw new Error("Failed to fetch leaderboard");
      return api.users.leaderboard.responses[200].parse(await res.json());
    },
  });
}

export function useFollowUser() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.users.follow.path, { id });
      const res = await fetch(url, { method: "POST" });
      if (!res.ok) throw new Error("Failed to follow user");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.users.get.path] });
      queryClient.invalidateQueries({ queryKey: [api.users.leaderboard.path] });
      toast({ title: "Updated following status" });
    },
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (updates: { username?: string; bio?: string; avatar?: string; theme?: string; isPrivate?: boolean }) => {
      const res = await fetch(api.settings.updateProfile.path, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error("Failed to update profile");
      return api.settings.updateProfile.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.users.get.path] });
      toast({ title: "Profile updated successfully!" });
    },
    onError: (err) => {
      toast({ 
        variant: "destructive", 
        title: "Error updating profile", 
        description: err.message 
      });
    },
  });
}
