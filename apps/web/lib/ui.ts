export type ClassValue = string | false | null | undefined;

function splitModifier(token: string): [string, string] {
  let bracketDepth = 0;
  let lastColon = -1;
  for (let index = 0; index < token.length; index += 1) {
    const character = token[index];
    if (character === '[') bracketDepth += 1;
    if (character === ']') bracketDepth = Math.max(0, bracketDepth - 1);
    if (character === ':' && bracketDepth === 0) lastColon = index;
  }
  return lastColon === -1
    ? ['', token]
    : [token.slice(0, lastColon + 1), token.slice(lastColon + 1)];
}

function tailwindGroup(token: string) {
  const [modifier, value] = splitModifier(token);
  const grouped = (group: string) => modifier + group;
  const edge = value.match(/^(p|m)(x|y|t|r|b|l|s|e)?-/);
  if (edge) return grouped(edge[1]! + (edge[2] || ''));
  const dimension = value.match(/^(w|min-w|max-w|h|min-h|max-h)-/);
  if (dimension) return grouped(dimension[1]!);
  const grid = value.match(/^(grid-cols|grid-rows|auto-cols|auto-rows|grid-flow)-/);
  if (grid) return grouped(grid[1]!);
  const gap = value.match(/^(gap|gap-x|gap-y)-/);
  if (gap) return grouped(gap[1]!);
  const radius = value.match(/^(rounded|rounded-[trblse]{1,2})($|-)/);
  if (radius) return grouped(radius[1]!);
  const overflow = value.match(/^overflow(-[xy])?-/);
  if (overflow) return grouped('overflow' + (overflow[1] || ''));
  if (/^bg-/.test(value)) return grouped('bg');
  if (/^border-(?![trblxyse]($|-))/.test(value)) return grouped('border-color');
  if (value === 'border' || /^border-[0-9]/.test(value)) return grouped('border-width');
  const borderSide = value.match(/^border-([trblxyse])($|-[0-9])/);
  if (borderSide) return grouped('border-' + borderSide[1]! + '-width');
  if (/^text-(left|center|right|justify)$/.test(value)) return grouped('text-align');
  if (/^text-(xs|sm|base|lg|xl|[2-9]xl|\[.+\])$/.test(value)) return grouped('text-size');
  if (/^text-/.test(value)) return grouped('text-color');
  if (/^font-/.test(value)) return grouped('font');
  if (/^leading-/.test(value)) return grouped('leading');
  if (/^tracking-/.test(value)) return grouped('tracking');
  if (/^shadow/.test(value)) return grouped('shadow');
  if (/^opacity-/.test(value)) return grouped('opacity');
  if (/^z-/.test(value)) return grouped('z');
  if (/^items-/.test(value)) return grouped('items');
  if (/^justify-/.test(value)) return grouped('justify');
  if (/^content-/.test(value)) return grouped('content');
  if (/^self-/.test(value)) return grouped('self');
  if (/^place-/.test(value))
    return grouped(value.match(/^place-(items|content|self)-/)?.[1] || value);
  if (/^(block|inline-block|inline|flex|inline-flex|grid|inline-grid|hidden)$/.test(value))
    return grouped('display');
  if (/^flex-(row|row-reverse|col|col-reverse)$/.test(value)) return grouped('flex-direction');
  if (/^flex-(wrap|wrap-reverse|nowrap)$/.test(value)) return grouped('flex-wrap');
  if (/^flex-(none|auto|initial|[0-9]+|\[.+\])$/.test(value)) return grouped('flex-size');
  if (/^(grow|shrink)(-|$)/.test(value))
    return grouped(value.startsWith('grow') ? 'grow' : 'shrink');
  if (/^order-/.test(value)) return grouped('order');
  return modifier + value;
}

export function cn(...values: ClassValue[]) {
  const output: string[] = [];
  const groupIndex = new Map<string, number>();
  for (const value of values) {
    if (!value) continue;
    for (const token of value.trim().split(/\s+/)) {
      if (!token) continue;
      const group = tailwindGroup(token);
      const previous = groupIndex.get(group);
      if (previous === undefined) {
        groupIndex.set(group, output.length);
        output.push(token);
      } else {
        output[previous] = token;
      }
    }
  }
  return output.join(' ');
}

export type FarmAsOf = { farmLocal: string } | { instant: Date | number; timeZone: string };

export function formatAsOf(value: FarmAsOf) {
  if ('farmLocal' in value) return value.farmLocal;
  if (!value.timeZone || (!value.timeZone.includes('/') && value.timeZone !== 'UTC')) {
    throw new Error(
      'formatAsOf requires an IANA farm timezone or an already resolved farm-local string.',
    );
  }
  const instant = value.instant instanceof Date ? value.instant : new Date(value.instant);
  if (Number.isNaN(instant.getTime())) throw new Error('formatAsOf received an invalid instant.');
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: value.timeZone,
    timeZoneName: 'short',
  }).format(instant);
}
