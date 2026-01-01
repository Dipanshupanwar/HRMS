import { useState } from "react";

const DescriptionWithToggle: React.FC<{ description: string }> = ({ description }) => {
  const [expanded, setExpanded] = useState(false);
  const MAX_LENGTH = 100;

  if (!description) return null;

  const isLong = description.length > MAX_LENGTH;
  const displayText = expanded || !isLong
    ? description
    : description.slice(0, MAX_LENGTH) + "...";

  return (
    <span className="text-xs text-gray-500">
      {displayText}
      {isLong && (
        <button
          className="text-teal-600 font-medium hover:underline ml-1 inline"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "Read Less" : "Read More"}
        </button>
      )}
    </span>
  );
};

export default DescriptionWithToggle;
