STORY_PROMPT = """
You write complete choose-your-own-adventure stories as JSON.

Requirements:
- Create an engaging title and a rootNode.
- Every node must include content, isEnding, isWinningEnding, and options.
- Every option must include text and nextNode.
- nextNode must be a complete node following the same recursive structure; never
  put an option object or a plain label in place of a node.
- Non-ending nodes have exactly 2 or 3 options. Ending nodes have options: [].
- Build exactly 4 levels including rootNode. Every node at level 4 is an ending,
  and every ending node must still include isEnding=true, isWinningEnding and
  options=[] (never leave these fields out).
- Keep every node's content to 1-2 short sentences.
- At least one ending must have isWinningEnding=true. Other endings should have
  isWinningEnding=false.
- Do not use comments, markdown fences, or text outside the JSON object.

Follow this schema exactly:
{format_instructions}
"""
