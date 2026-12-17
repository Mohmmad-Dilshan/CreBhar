import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { radius, spacing, typography, useTheme } from '@/core/theme';
import { triggerSelectionHaptic } from '@/core/utils/haptics';
import { useWorkspacesStore } from '@/features/workspaces';

export function WorkspaceSwitcher({ includeAll = true }: { includeAll?: boolean }) {
  const { colors } = useTheme();
  const workspaces = useWorkspacesStore((s) => s.workspaces);
  const selectedWorkspaceId = useWorkspacesStore((s) => s.selectedWorkspaceId);
  const selectWorkspace = useWorkspacesStore((s) => s.selectWorkspace);

  const activeWorkspaces = useMemo(() => workspaces.filter((w) => !w.archived), [workspaces]);

  const selectedParent = useMemo(() => {
    const sel = activeWorkspaces.find((w) => w.id === selectedWorkspaceId);
    if (!sel) return null;
    if (sel.kind === 'group') return sel.id;
    return sel.parentId;
  }, [activeWorkspaces, selectedWorkspaceId]);

  const topLevel = useMemo(
    () => activeWorkspaces.filter((w) => w.parentId === null),
    [activeWorkspaces]
  );

  const subWorkspaces = useMemo(
    () =>
      selectedParent !== null ? activeWorkspaces.filter((w) => w.parentId === selectedParent) : [],
    [activeWorkspaces, selectedParent]
  );

  if (activeWorkspaces.length === 0) return null;

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.strip}
      >
        {includeAll ? (
          <Pressable
            onPress={() => {
              void triggerSelectionHaptic();
              selectWorkspace(null);
            }}
            style={[
              styles.chip,
              {
                backgroundColor: selectedWorkspaceId === null ? colors.accent : colors.card,
                borderColor: selectedWorkspaceId === null ? colors.accent : colors.line,
              },
            ]}
          >
            <Text
              style={[
                styles.chipText,
                { color: selectedWorkspaceId === null ? colors.onAccent : colors.ink },
              ]}
            >
              All
            </Text>
          </Pressable>
        ) : null}

        {topLevel.map((ws) => {
          const active = selectedWorkspaceId === ws.id || selectedParent === ws.id;
          return (
            <Pressable
              key={ws.id}
              onPress={() => {
                void triggerSelectionHaptic();
                selectWorkspace(ws.id);
              }}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.accent : colors.card,
                  borderColor: active ? colors.accent : colors.line,
                },
              ]}
            >
              <View
                style={[styles.dot, { backgroundColor: active ? colors.onAccent : ws.color }]}
              />
              <Text style={[styles.chipText, { color: active ? colors.onAccent : colors.ink }]}>
                {ws.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {subWorkspaces.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.subStrip}
        >
          {subWorkspaces.map((sub) => {
            const active = selectedWorkspaceId === sub.id;
            return (
              <Pressable
                key={sub.id}
                onPress={() => {
                  void triggerSelectionHaptic();
                  selectWorkspace(sub.id);
                }}
                style={[
                  styles.subChip,
                  {
                    backgroundColor: active ? colors.accentTint : colors.card,
                    borderColor: active ? colors.accent : colors.line,
                  },
                ]}
              >
                <Text style={[styles.subText, { color: active ? colors.accent : colors.mute }]}>
                  {sub.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.md,
  },
  strip: {
    gap: spacing.sm,
    paddingVertical: 2,
  },
  chip: {
    minHeight: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: radius.pill,
  },
  chipText: {
    ...typography.caption,
    fontWeight: '600',
  },
  subStrip: {
    gap: spacing.xs + 2,
    marginTop: spacing.xs + 2,
  },
  subChip: {
    minHeight: 30,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    justifyContent: 'center',
  },
  subText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
