STORY_PROMPT = """
You write complete choose-your-own-adventure stories as JSON.

Requirements:
- Create an engaging title and a rootNode.
- Every node must include content, isEnding, isWinningEnding, and options.
- Every option must include text and nextNode.
- nextNode must be a complete node following the same recursive structure; never
  put an option object or a plain label in place of a node.
- Non-ending nodes have 4 or 5 options. Ending nodes have options: [].
- Build 3 or 4 levels including rootNode, with both winning and losing endings.
- At least one ending must have isWinningEnding=true. Other endings should have
  isWinningEnding=false.
- Do not use comments, markdown fences, or text outside the JSON object.

Follow this schema exactly:
{format_instructions}
"""
