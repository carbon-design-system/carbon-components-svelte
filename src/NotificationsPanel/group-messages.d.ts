import type { Message } from "../Notification/messages.js";

export interface TimeOptions {
  now: number;
  locale?: string;
  timeZone?: string;
}

export interface MessageGroup {
  key: string;
  label: string;
  messages: Message[];
}

export function isNew(message: Message): boolean;

export function placeMessages(
  messages: ReadonlyArray<Message>,
  places: Map<string, number>,
): Map<string, number>;

export function groupMessages(
  messages: ReadonlyArray<Message>,
  options: TimeOptions & {
    attention: string;
    running: string;
    places?: ReadonlyMap<string, number>;
  },
): MessageGroup[];

export function limitGroups<Group extends { messages: Message[] }>(
  groups: Group[],
  max: number,
): Array<Group & { total: number }>;

export function messageTime(
  time: number,
  options: TimeOptions & { withDate: boolean },
): string;
