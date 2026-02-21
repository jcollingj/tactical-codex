interface BattleEvent {
  id: number;
  topic: string;
}

interface EventFeedProps {
  events: BattleEvent[];
}

const formatTopic = (topic: string): string => {
  const last = topic.split(".").pop() ?? topic;
  return last.replace(/([A-Z])/g, " $1").replace(/[_-]/g, " ").trim();
};

export function EventFeed({ events }: EventFeedProps) {
  const recent = events.slice(-5);

  if (recent.length === 0) {
    return null;
  }

  return (
    <div className="pointer-events-none absolute bottom-3 left-3 z-10 max-w-56">
      <div className="space-y-0.5">
        {recent.map((event, index) => {
          const isNewest = index === recent.length - 1;
          return (
            <p
              key={event.id}
              className={`font-pixel text-[7px] leading-relaxed ${
                isNewest ? "text-slate-300" : "text-slate-500"
              }`}
              style={{ opacity: 0.4 + (index / recent.length) * 0.6 }}
            >
              {formatTopic(event.topic)}
            </p>
          );
        })}
      </div>
    </div>
  );
}
