import { loadContent } from "@/lib/content/load";

// M0~M2 확인용 임시 홈: 콘텐츠가 빌드 때 읽히는지만 보여준다. 실제 화면은 M3에서 만든다.
export default function Home() {
  const { topics } = loadContent();
  return (
    <main className="mx-auto max-w-xl px-4 py-12">
      <h1 className="text-2xl font-semibold">같은 질문, 다른 철학자</h1>
      <ul className="mt-8 space-y-6">
        {topics.map((topic) => (
          <li key={topic.id}>
            <h2 className="font-semibold">{topic.name}</h2>
            <ul className="mt-2 space-y-1 text-sm">
              {topic.questions.map((q) => (
                <li key={q.id}>{q.title}</li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </main>
  );
}
