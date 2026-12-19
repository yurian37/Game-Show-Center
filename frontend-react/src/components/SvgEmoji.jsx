import React from 'react';

// Registry of raw SVG strings or direct paths for all 92 icons
const emojiToNameMap = {
  '🏆': 'trophy',
  '⚙': 'gear',
  '⚙️': 'gear',
  '🎯': 'target',
  '⚠': 'warning',
  '⚠️': 'warning',
  '✨': 'sparkles',
  '🔒': 'lock',
  '🔄': 'refresh',
  '🏁': 'flag',
  '⚡': 'lightning',
  '🚀': 'rocket',
  '⚔': 'swords',
  '⚔️': 'swords',
  '👑': 'crown',
  '💡': 'bulb',
  '⏱': 'stopwatch',
  '👁': 'eye',
  '👁️': 'eye',
  '⏳': 'hourglass',
  '⌛': 'hourglass',
  '🖼': 'image',
  '🖼️': 'image',
  '✓': 'check',
  '✅': 'check-circle',
  '💾': 'save',
  '⏸': 'pause',
  '▶': 'play',
  '🎮': 'gamepad',
  '🌐': 'globe',
  '🌍': 'globe',
  '📁': 'folder',
  '📂': 'folder-open',
  '🙈': 'monkey-hide',
  '🎭': 'masks',
  '🔍': 'search',
  '🔎': 'search-plus',
  '➕': 'plus',
  '✕': 'close',
  '❌': 'close',
  '✖': 'close',
  '⏹': 'stop',
  '📖': 'book',
  '🗑': 'trash',
  '🗑️': 'trash',
  '🎵': 'music',
  '🌪': 'vortex',
  '🌀': 'vortex',
  '🚧': 'construction',
  '🚫': 'prohibited',
  '📊': 'chart',
  '🔊': 'speaker',
  '🔇': 'speaker-mute',
  '🎰': 'slot-machine',
  '👤': 'user',
  '👥': 'users',
  '🥇': 'medal-gold',
  '🥈': 'medal-silver',
  '🥉': 'medal-bronze',
  '🔤': 'letters-abc',
  '🔠': 'letters-case',
  '🎲': 'dice',
  '📸': 'camera-flash',
  '📷': 'camera',
  '⏮': 'previous',
  '↩': 'back',
  '🠔': 'back',
  '📋': 'clipboard',
  '🔗': 'link',
  '📄': 'document',
  '🤝': 'handshake',
  '🌫': 'fog',
  '🎨': 'palette',
  '⭐': 'star',
  '★': 'star',
  '🔥': 'fire',
  '💀': 'skull',
  '📜': 'scroll',
  '❓': 'question',
  '🧭': 'compass',
  '🏛': 'monument',
  '🧱': 'bricks',
  '😢': 'sad',
  '📢': 'megaphone',
  '🎉': 'party',
  '📥': 'inbox',
  '🏠': 'home',
  '🖥': 'desktop',
  '❤': 'heart',
  '🖤': 'heart',
  '💳': 'credit-card',
  '🔑': 'key',
  '🧩': 'puzzle',
  '🔴': 'circle-dot',
  '🔵': 'circle-dot',
  '🟡': 'circle-dot',
  '⚪': 'circle-outline',
  '●': 'circle-filled',
  '○': 'circle-outline',
  '▼': 'caret-down',
  '➔': 'arrow-right',
  '👇': 'arrow-down',
  '🧊': 'ice',
  '🍊': 'citrus',
  '🧪': 'flask',
  '〰': 'wave',
  '〰️': 'wave',
  '🇪🇸': 'flag-es',
  '🇺🇸': 'flag-us',
  '🇫🇷': 'flag-fr',
  '🇧🇷': 'flag-br'
};

const SPRITE_URL = `${import.meta.env.BASE_URL}emoji-sprite.svg`;

const AVAILABLE_ICONS = new Set([
  'arrow-down', 'arrow-right', 'back', 'book', 'bricks', 'bulb', 'camera-flash', 'camera',
  'caret-down', 'chart', 'check-circle', 'check', 'circle-dot', 'circle-filled', 'circle-outline',
  'citrus', 'clipboard', 'close', 'compass', 'construction', 'credit-card', 'crown', 'desktop',
  'dice', 'document', 'eye-off', 'eye', 'fire', 'flag-br', 'flag-es', 'flag-fr', 'flag-us', 'flag',
  'flask', 'fog', 'folder-open', 'folder', 'gamepad', 'gear', 'globe', 'handshake', 'heart', 'help',
  'home', 'hourglass', 'ice', 'image', 'inbox', 'info', 'key', 'letters-abc', 'letters-case',
  'lightbulb', 'lightning', 'link', 'lock', 'masks', 'medal-bronze', 'medal-gold', 'medal-silver',
  'megaphone', 'monitor', 'monkey-hide', 'monument', 'music', 'musical-notes', 'palette', 'party',
  'pause', 'play', 'plus', 'previous', 'prohibited', 'puzzle', 'question', 'refresh', 'rocket',
  'sad', 'save', 'scroll', 'search-plus', 'search', 'settings', 'skull', 'slot-machine', 'sparkles',
  'speaker-mute', 'speaker', 'star', 'stop', 'stopwatch', 'swords', 'target', 'timer', 'trash',
  'trophy', 'user', 'users', 'volume', 'vortex', 'warning', 'wave'
]);

export function resolveIconName(nameOrEmoji) {
  if (!nameOrEmoji) return 'gear';
  return emojiToNameMap[nameOrEmoji] || nameOrEmoji;
}

export default function SvgEmoji({ name, emoji, size, decorative, className = '', style = {}, ...props }) {
  const iconName = resolveIconName(emoji || name);
  const sizeValue = size ? (typeof size === 'number' ? `${size}px` : size) : '1em';
  const sizeStyle = { width: sizeValue, height: sizeValue };
  const hasAccessibleLabel = Boolean(props['aria-label'] || props['aria-labelledby']);
  const isDecorative = decorative !== undefined ? decorative : !hasAccessibleLabel;
  const a11yProps = isDecorative
    ? { 'aria-hidden': 'true' }
    : { role: props.role || 'img' };

  if (!AVAILABLE_ICONS.has(iconName)) {
    return (
      <span
        {...a11yProps}
        className={`inline-block ${className}`}
        style={{ ...sizeStyle, ...style }}
        {...props}
      >
        {emoji || name}
      </span>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      focusable="false"
      {...a11yProps}
      className={`inline-block align-middle shrink-0 select-none ${className}`}
      style={{
        verticalAlign: '-0.125em',
        color: 'inherit',
        ...sizeStyle,
        ...style
      }}
      {...props}
    >
      <use href={`${SPRITE_URL}#gsc-${iconName}`} />
    </svg>
  );
}

// Regex matching all mapped emojis
const EMOJI_REGEX = /([\uD800-\uDBFF][\uDC00-\uDFFF]|[\u2600-\u27bf\u2300-\u23ff\u2b50-\u2b55\u203c-\u2049\u2194-\u21aa\u25aa-\u25fe\u2700-\u27bf\u21a9\u2705\u274c\u2716\u2795\u2702-\u27b0\u3030])/g;

/**
 * Replaces emoji characters inside a text string with <SvgEmoji /> components.
 */
export function renderTextWithEmojis(text, className = '') {
  if (typeof text !== 'string') return text;
  const parts = [];
  let lastIndex = 0;
  let match;

  EMOJI_REGEX.lastIndex = 0;
  while ((match = EMOJI_REGEX.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const emojiChar = match[0];
    const iconName = emojiToNameMap[emojiChar];
    if (iconName) {
      parts.push(<SvgEmoji key={match.index} emoji={emojiChar} className={className} />);
    } else {
      parts.push(emojiChar);
    }
    lastIndex = EMOJI_REGEX.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts.length > 0 ? parts : text;
}
