import { cn } from "@/lib/utils";

interface RobotMascotProps {
  variant?: "blue" | "pink";
  emotion?: "happy" | "thinking" | "pointing";
}

export function RobotMascot({
  variant = "blue",
  emotion = "happy",
}: RobotMascotProps) {
  if (variant === "pink") {
    return (
      <div className="animate-robot-idle" aria-hidden="true">
        <div className="w-16 h-20 relative">
          <div className="absolute bottom-0 w-12 h-10 bg-gradient-to-b from-pink-pastel to-pink-400 rounded-xl left-1/2 -translate-x-1/2 shadow-sm">
            <div className="absolute top-2 left-1/2 -translate-x-1/2 flex gap-1">
              <div className="w-1.5 h-1.5 rounded-full bg-white/60" />
              <div className="w-1.5 h-1.5 rounded-full bg-white/60" />
            </div>
          </div>
          <div className="absolute top-0 w-10 h-9 bg-gradient-to-b from-pink-pastel to-pink-300 rounded-xl left-1/2 -translate-x-1/2 shadow-sm">
            <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-1 h-2 bg-soft-peach rounded-full">
              <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-wakahim rounded-full animate-pulse" />
            </div>
            <div className="absolute top-3 left-1/2 -translate-x-1/2 flex gap-2">
              <div className="w-2 h-2 bg-foreground rounded-full" />
              <div className="w-2 h-2 bg-foreground rounded-full" />
            </div>
            <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-1 bg-foreground/50 rounded-full" />
          </div>
          <div className="absolute bottom-6 -left-1 w-2 h-4 bg-pink-pastel rounded-full" />
          <div className="absolute bottom-6 -right-1 w-2 h-4 bg-pink-pastel rounded-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="relative animate-robot-idle w-20 h-24" aria-hidden="true">
      {/* Body */}
      <div className="absolute bottom-0 w-16 h-14 bg-gradient-to-b from-baby-blue to-blue-300 rounded-2xl left-1/2 -translate-x-1/2 shadow-sm">
        <div className="absolute top-3 left-1/2 -translate-x-1/2 flex gap-1.5">
          <div className="w-2 h-2 rounded-full bg-soft-peach" />
          <div className="w-2 h-2 rounded-full bg-pink-pastel" />
        </div>
      </div>
      {/* Head */}
      <div className="absolute top-0 w-14 h-12 bg-gradient-to-b from-baby-blue to-blue-200 rounded-2xl left-1/2 -translate-x-1/2 shadow-sm">
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-1 h-3 bg-pink-pastel rounded-full">
          <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-soft-peach rounded-full animate-pulse" />
        </div>
        <div className="absolute top-4 left-1/2 -translate-x-1/2 flex gap-3">
          <div className="w-2.5 h-2.5 bg-foreground rounded-full">
            <div className="w-1 h-1 bg-white rounded-full mt-0.5 ml-0.5" />
          </div>
          <div className="w-2.5 h-2.5 bg-foreground rounded-full">
            <div className="w-1 h-1 bg-white rounded-full mt-0.5 ml-0.5" />
          </div>
        </div>
        <div
          className={cn(
            "absolute bottom-2 left-1/2 -translate-x-1/2",
            emotion === "happy"
              ? "w-4 h-2 border-b-2 border-foreground rounded-b-full"
              : "w-3 h-1 bg-foreground/60 rounded-full"
          )}
        />
      </div>
      <div className="absolute bottom-8 -left-2 w-3 h-6 bg-baby-blue rounded-full" />
      <div className="absolute bottom-8 -right-2 w-3 h-6 bg-baby-blue rounded-full" />
    </div>
  );
}
