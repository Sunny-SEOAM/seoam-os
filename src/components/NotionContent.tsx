import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export default function NotionContent({ markdown }: { markdown: string }) {
  return (
    <div className="notion-content text-sm leading-relaxed">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{markdown}</ReactMarkdown>
    </div>
  );
}
