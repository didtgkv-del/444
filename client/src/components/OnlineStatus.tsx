import { useUserOnlineStatus } from "@/hooks/use-websocket";

interface OnlineStatusProps {
  userId: number;
  className?: string;
}

export function OnlineStatus({ userId, className = "" }: OnlineStatusProps) {
  const isOnline = useUserOnlineStatus(userId);

  return (
    <div className={`relative ${className}`}>
      <div
        className={`absolute bottom-0 right-0 w-4 h-4 rounded-full border-2 border-background ${
          isOnline ? "bg-green-500" : "bg-gray-500"
        }`}
        title={isOnline ? "Online" : "Offline"}
      />
    </div>
  );
}
