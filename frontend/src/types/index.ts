export type StoryOption = {
  text: string;
  node_id: string | null;
};

export type StoryNode = {
  id: string;
  content: string;
  is_ending: boolean;
  is_winning_ending: boolean;
  options: StoryOption[];
};

export type CompleteStory = {
  id: string;
  title: string;
  session_id: string | null;
  created_at: string;
  root_node: StoryNode;
  all_nodes: Record<string, StoryNode>;
};