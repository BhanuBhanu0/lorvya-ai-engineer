export function getBasicReply(task: string): string | undefined {
  const message = task.trim().toLowerCase()
    .replace(/[.!?,]+$/g, "")
    .trim();

  if (!message) return undefined;

  const greetings = [
    "hi", "hello", "hey",
    "hi lorvya", "hello lorvya", "hey lorvya",
    "good morning", "good afternoon", "good evening"
  ];

  if (greetings.includes(message)) {
    return "Hello! I'm LORVYA, your AI software engineering assistant. How can I help you today?";
  }

  if (["how are you", "how are you lorvya", "how are you doing"].includes(message)) {
    return "I'm ready to help! What would you like to work on today?";
  }

  if (["who are you", "what are you", "what is lorvya", "introduce yourself"].includes(message)) {
    return "I'm LORVYA, your AI software engineering assistant. I can help inspect code, analyze projects, run tests, and assist with software development.";
  }

  if (["thanks", "thank you", "thanks lorvya"].includes(message)) {
    return "You're welcome! Let me know what you'd like to do next.";
  }

  if (["help", "what can you do", "what can you do lorvya"].includes(message)) {
    return "I can inspect project files, explain code, investigate bugs, help edit files, and run supported tests. Tell me what you want to accomplish.";
  }

  return undefined;
}
