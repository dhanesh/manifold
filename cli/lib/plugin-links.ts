/**
 * Command text as the Claude Code plugin ships it.
 *
 * Claude Code does not tell the model which folder a command file came from, so a relative
 * reference link cannot be opened. It does expand ${CLAUDE_PLUGIN_ROOT} inside plugin commands.
 *
 * Shared by scripts/sync-plugin.ts (writes) and doctor.ts (checks), so the two cannot disagree.
 */
export function toPluginCommand(markdown: string): string {
  return markdown.replaceAll('](references/', () => '](${CLAUDE_PLUGIN_ROOT}/commands/references/');
}
