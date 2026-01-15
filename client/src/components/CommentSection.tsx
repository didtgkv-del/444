import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { ThumbsUp, Heart, Frown, Laugh, Trash2, Edit2, Reply } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { api, buildUrl } from '@shared/routes';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';

interface Comment {
  id: number;
  content: string;
  author: {
    id: number;
    username: string;
    avatar: string | null;
  };
  createdAt: string;
  updatedAt: string | null;
  isEdited: boolean;
  parentId: number | null;
  replies: Comment[];
  reactionsCount: {
    like: number;
    love: number;
    sad: number;
    haha: number;
  };
}

interface CommentItemProps {
  comment: Comment;
  postId: number;
  onReply: (parentId: number) => void;
  replyingTo: number | null;
}

function CommentItem({ comment, postId, onReply, replyingTo }: CommentItemProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(comment.content);
  const [showReplies, setShowReplies] = useState(true);

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const url = buildUrl(api.comments.delete.path, { id: comment.id });
      const res = await fetch(url, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete comment');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.comments.list.path, postId] });
      toast({ title: 'Comment deleted' });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (content: string) => {
      const url = buildUrl(api.comments.update.path, { id: comment.id });
      const res = await fetch(url, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      });
      if (!res.ok) throw new Error('Failed to update comment');
      return api.comments.update.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      setIsEditing(false);
      queryClient.invalidateQueries({ queryKey: [api.comments.list.path, postId] });
      toast({ title: 'Comment updated' });
    },
  });

  const reactionMutation = useMutation({
    mutationFn: async (type: string) => {
      const res = await fetch(api.reactions.toggle.path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ commentId: comment.id, type }),
      });
      if (!res.ok) throw new Error('Failed to toggle reaction');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.comments.list.path, postId] });
    },
  });

  const reactionIcons = {
    like: ThumbsUp,
    love: Heart,
    sad: Frown,
    haha: Laugh,
  };

  const isOwner = user?.id === comment.author.id;

  return (
    <div className={`${comment.parentId ? 'ml-8 mt-3' : ''}`}>
      <Card className="p-4 bg-secondary/50 border-white/10">
        <div className="flex gap-3">
          <img
            src={comment.author.avatar || `https://api.dicebear.com/9.x/avataaars/svg?seed=${comment.author.username}`}
            className="w-10 h-10 rounded-full"
            alt={comment.author.username}
          />
          <div className="flex-1">
            <div className="flex justify-between items-start mb-2">
              <div>
                <p className="font-semibold text-white">{comment.author.username}</p>
                <p className="text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
                  {comment.isEdited && ' • Edited'}
                </p>
              </div>
              {isOwner && (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setIsEditing(true);
                      setEditContent(comment.content);
                    }}
                  >
                    <Edit2 className="w-4 h-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => deleteMutation.mutate()}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              )}
            </div>

            {isEditing ? (
              <div className="flex gap-2 mt-2">
                <Input
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  className="flex-1"
                />
                <Button
                  size="sm"
                  onClick={() => updateMutation.mutate(editContent)}
                  disabled={updateMutation.isPending}
                >
                  Save
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setIsEditing(false)}
                >
                  Cancel
                </Button>
              </div>
            ) : (
              <p className="text-gray-300 mb-3">{comment.content}</p>
            )}

            {/* Reactions */}
            <div className="flex gap-2 items-center flex-wrap mb-2">
              {Object.entries(reactionIcons).map(([type, Icon]) => {
                const count = comment.reactionsCount[type as keyof typeof comment.reactionsCount] || 0;
                return (
                  <Button
                    key={type}
                    size="sm"
                    variant="outline"
                    onClick={() => reactionMutation.mutate(type)}
                    className="gap-1 h-8"
                    disabled={reactionMutation.isPending}
                  >
                    <Icon className="w-4 h-4" />
                    {count > 0 && <span>{count}</span>}
                  </Button>
                );
              })}
              {!comment.parentId && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => onReply(comment.id)}
                  className="gap-1"
                >
                  <Reply className="w-4 h-4" />
                  Reply
                </Button>
              )}
            </div>

            {/* Replies */}
            {comment.replies.length > 0 && (
              <div className="mt-3">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setShowReplies(!showReplies)}
                  className="text-xs"
                >
                  {showReplies ? 'Hide' : 'Show'} {comment.replies.length} {comment.replies.length === 1 ? 'reply' : 'replies'}
                </Button>
                {showReplies && (
                  <div className="mt-2 space-y-2">
                    {comment.replies.map((reply) => (
                      <CommentItem
                        key={reply.id}
                        comment={reply}
                        postId={postId}
                        onReply={onReply}
                        replyingTo={replyingTo}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}

export function CommentSection({ postId }: { postId: number }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [newComment, setNewComment] = useState('');
  const [replyingTo, setReplyingTo] = useState<number | null>(null);
  const queryClient = useQueryClient();

  const { data: comments, isLoading } = useQuery({
    queryKey: [api.comments.list.path, postId],
    queryFn: async () => {
      const url = buildUrl(api.comments.list.path, { id: postId });
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch comments');
      return api.comments.list.responses[200].parse(await res.json()) as Comment[];
    },
  });

  const createMutation = useMutation({
    mutationFn: async (content: string) => {
      const url = buildUrl(api.comments.create.path, { id: postId });
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, parentId: replyingTo || undefined }),
      });
      if (!res.ok) throw new Error('Failed to create comment');
      return api.comments.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      setNewComment('');
      setReplyingTo(null);
      queryClient.invalidateQueries({ queryKey: [api.comments.list.path, postId] });
      toast({ title: 'Comment posted' });
    },
    onError: () => {
      toast({ variant: 'destructive', title: 'Failed to post comment' });
    },
  });

  const handleSubmit = () => {
    if (!newComment.trim()) return;
    if (!user) {
      toast({ variant: 'destructive', title: 'Please login to comment' });
      return;
    }
    createMutation.mutate(newComment);
  };

  if (isLoading) {
    return <div className="text-center py-4 text-muted-foreground">Loading comments...</div>;
  }

  return (
    <div className="space-y-4 mt-8">
      <h3 className="text-lg font-bold text-white">Comments ({comments?.length || 0})</h3>

      {/* Add Comment */}
      <div className="flex gap-2">
        <Input
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder={replyingTo ? "Write a reply..." : "Add a comment..."}
          className="flex-1"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSubmit();
            }
          }}
        />
        <Button
          onClick={handleSubmit}
          disabled={createMutation.isPending || !newComment.trim()}
          className="bg-primary text-primary-foreground"
        >
          {createMutation.isPending ? 'Posting...' : 'Post'}
        </Button>
        {replyingTo && (
          <Button
            variant="outline"
            onClick={() => setReplyingTo(null)}
          >
            Cancel
          </Button>
        )}
      </div>

      {/* Comment List */}
      <div className="space-y-4">
        {comments && comments.length === 0 ? (
          <p className="text-center py-8 text-muted-foreground">No comments yet. Be the first to comment!</p>
        ) : (
          comments?.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              postId={postId}
              onReply={setReplyingTo}
              replyingTo={replyingTo}
            />
          ))
        )}
      </div>
    </div>
  );
}
