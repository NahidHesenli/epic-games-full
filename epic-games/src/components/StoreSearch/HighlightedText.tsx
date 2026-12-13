interface HighlightedTextProps {
  text: string;
  query: string;
}

function HighlightedText({ text, query }: HighlightedTextProps) {
  const keyword = query.trim();

  if (!keyword) return <>{text}</>;

  const index = text.toLowerCase().indexOf(keyword.toLowerCase());

  if (index === -1) {
    return <>{text}</>;
  }

  return (
    <>
      {text.slice(0, index)}
      <span className="font-semibold text-epic-blue">{text.slice(index, index + keyword.length)}</span>
      {text.slice(index + keyword.length)}
    </>
  );
}

export default HighlightedText;
