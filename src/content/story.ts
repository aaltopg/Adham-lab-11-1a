export type StoryChoice = {
  id: string;
  label: string;
  nextNodeId: string;
};

export type StoryNode = {
  id: string;
  sceneId: string;
  title: string;
  dialogue: string;
  backgroundAsset?: string;
  characterAssetIds?: string[];
  miniGameId?: string;
  nextNodeId?: string;
  choices?: StoryChoice[];
};

export type StoryDefinition = {
  id: string;
  startNodeId: string;
  nodes: Record<string, StoryNode>;
};

// Browser MVP: a short Arabic-first story whose branches reconverge before play.
export const ADHAM_MVP_STORY: StoryDefinition = {
  id: "adham-browser-mvp",
  startNodeId: "welcome",
  nodes: {
    welcome: {
      id: "welcome", sceneId: "intro", title: "مغامرة أدهم تبدأ هنا",
      dialogue: "في معمل مضيء وسط الوادي، ظهرت بوابة غامضة. على لوحتها عشر بلورات تنتظر مستكشفًا يختار طريقه بنفسه. المستكشف ده أنت يا أدهم!",
      choices: [
        { id: "curious", label: "أستكشف سرّ المعمل", nextNodeId: "curiosity" },
        { id: "brave", label: "أبدأ بالتحدي", nextNodeId: "courage" },
      ],
    },
    curiosity: {
      id: "curiosity", sceneId: "story", title: "فضول يصنع اكتشافًا",
      dialogue: "لاحظ أدهم إن ألوان اللوحة بتتكرر. سأل نفسه إيه اللي بيربط بينها، ولما ركّز ظهر له طريق البلورات. فضوله فتح أول باب.",
      nextNodeId: "shared",
    },
    courage: {
      id: "courage", sceneId: "story", title: "المحاولة تصنع طريقًا",
      dialogue: "مدّ أدهم إيده للوحة وبدأ يجرب خطوة خطوة. لما خفت ضوء إحدى البلورات، وقف وفكّر وحاول تاني. صبره كشف طريق البوابة.",
      nextNodeId: "shared",
    },
    shared: {
      id: "shared", sceneId: "game-intro", title: "مهمتك تبدأ",
      dialogue: "قدامك منصة فوق أرض الوادي وبوابة في آخر الطريق. اتحرك واقفز عشان تجمع البلورات العشر، وبعدها ارجع للبوابة. خُد وقتك يا بطل.",
      nextNodeId: "play",
    },
    play: { id: "play", sceneId: "game", title: "اللعب", dialogue: "اجمع البلورات وافتح البوابة." },
  },
};

export function validateStoryDefinition(input: unknown): string[] {
  const errors: string[] = [];
  if (!isRecord(input)) return ["Story definition must be an object."];

  if (typeof input.id !== "string" || !input.id.trim()) errors.push("Story id is required.");
  if (typeof input.startNodeId !== "string" || !input.startNodeId.trim()) {
    errors.push("A startNodeId is required.");
  }
  if (!isRecord(input.nodes)) {
    errors.push("Story nodes must be an object keyed by node id.");
    return errors;
  }

  const nodes = input.nodes;
  if (typeof input.startNodeId === "string" && !Object.hasOwn(nodes, input.startNodeId)) {
    errors.push(`Start node "${input.startNodeId}" does not exist.`);
  }

  for (const [key, value] of Object.entries(nodes)) {
    if (!isRecord(value)) {
      errors.push(`Node "${key}" must be an object.`);
      continue;
    }
    if (value.id !== key) errors.push(`Node key "${key}" must match its id.`);
    if (typeof value.sceneId !== "string" || !value.sceneId.trim()) {
      errors.push(`Node "${key}" needs a sceneId.`);
    }
    if (typeof value.title !== "string" || typeof value.dialogue !== "string") {
      errors.push(`Node "${key}" needs title and dialogue text.`);
    } else {
      if (!value.title.trim()) errors.push(`Node "${key}" needs a non-empty title.`);
      if (!value.dialogue.trim()) errors.push(`Node "${key}" needs non-empty narration text.`);
    }

    const choices = value.choices;
    if (choices !== undefined && !Array.isArray(choices)) {
      errors.push(`Node "${key}" choices must be an array.`);
    } else if (Array.isArray(choices)) {
      if (typeof value.nextNodeId === "string") {
        errors.push(`Node "${key}" cannot define both choices and nextNodeId.`);
      }
      const choiceIds = new Set<string>();
      for (const choice of choices) {
        if (!isRecord(choice) || typeof choice.id !== "string" ||
          typeof choice.label !== "string" || typeof choice.nextNodeId !== "string") {
          errors.push(`Node "${key}" contains an invalid choice.`);
          continue;
        }
        if (!choice.label.trim()) errors.push(`Choice in node "${key}" needs a non-empty label.`);
        if (choiceIds.has(choice.id)) errors.push(`Node "${key}" has duplicate choice id "${choice.id}".`);
        choiceIds.add(choice.id);
        if (!Object.hasOwn(nodes, choice.nextNodeId)) {
          errors.push(`Choice "${choice.id}" in node "${key}" points to missing node "${choice.nextNodeId}".`);
        }
      }
    }

    if (typeof value.nextNodeId === "string" && !Object.hasOwn(nodes, value.nextNodeId)) {
      errors.push(`Node "${key}" points to missing node "${value.nextNodeId}".`);
    }
  }

  return errors;
}

export class StoryEngine {
  private currentNodeId: string;

  constructor(private readonly definition: StoryDefinition, initialNodeId?: string) {
    const errors = validateStoryDefinition(definition);
    if (errors.length > 0) throw new Error(`Invalid story definition: ${errors.join(" ")}`);
    this.currentNodeId = initialNodeId && Object.hasOwn(definition.nodes, initialNodeId)
      ? initialNodeId : definition.startNodeId;
  }

  getCurrentNode(): StoryNode {
    return this.definition.nodes[this.currentNodeId];
  }

  getCurrentNodeId(): string {
    return this.currentNodeId;
  }

  isEnding(): boolean {
    const node = this.getCurrentNode();
    return !node.nextNodeId && (!node.choices || node.choices.length === 0);
  }

  advance(): boolean {
    const nextNodeId = this.getCurrentNode().nextNodeId;
    if (!nextNodeId) return false;
    this.currentNodeId = nextNodeId;
    return true;
  }

  choose(choiceId: string): boolean {
    const choice = this.getCurrentNode().choices?.find((item) => item.id === choiceId);
    if (!choice) return false;
    this.currentNodeId = choice.nextNodeId;
    return true;
  }
}

function isRecord(value: unknown): value is Record<string, any> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
