import type { Philosopher } from "@/lib/content/schema";

/** 철학자가 남긴 생각 3개. 설명 가능성: 생각마다 어느 책에서 나왔는지 함께 보인다. */
export function IdeaList({ ideas, className = "space-y-2" }: { ideas: Philosopher["ideas"]; className?: string }) {
  return (
    <ul className={className}>
      {ideas.map((idea) => (
        <li key={idea.text} className="flex gap-2 leading-relaxed">
          <span aria-hidden className="text-accent">
            “
          </span>
          <span>
            {idea.text}
            <span className="block text-xs text-muted">{idea.source}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
