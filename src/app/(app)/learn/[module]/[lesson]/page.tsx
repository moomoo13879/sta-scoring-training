import Link from "next/link";
import { notFound } from "next/navigation";
import { marked } from "marked";
import { Card, buttonClass } from "@/components/ui";
import { requireActiveUser } from "@/lib/auth";
import { getLesson, getModule } from "@/features/content/load";
import { markLessonComplete } from "@/features/learning/actions";

export default async function LessonPage({ params }: { params: Promise<{ module: string; lesson: string }> }) {
  const { module: moduleSlug, lesson: lessonSlug } = await params;
  await requireActiveUser();
  const mod = await getModule(moduleSlug).catch(() => notFound());
  const meta = mod.lessons.find((l) => l.slug === lessonSlug);
  if (!meta) notFound();
  const lesson = await getLesson(moduleSlug, lessonSlug);
  // Lesson Markdown comes from the reviewed /content folder in the repository,
  // so it is trusted. Content written in a future admin editor must be sanitised.
  const html = await marked.parse(lesson.markdown);
  const complete = markLessonComplete.bind(null, moduleSlug, lessonSlug);

  return (
    <div className="space-y-6">
      <Link href={`/learn/${moduleSlug}`} className="text-sm text-brand underline">← {mod.title}</Link>
      <Card>
        <h1 className="text-2xl font-semibold">{meta.title}</h1>
        <article className="lesson mt-4" dangerouslySetInnerHTML={{ __html: html }} />
      </Card>
      <form action={complete}>
        <button className={buttonClass}>Mark lesson complete</button>
      </form>
    </div>
  );
}
