import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  CheckCircle2,
  Clock,
  Feather,
  Keyboard,
  NotebookPen,
  Pause,
  Play,
  RotateCcw,
  Save,
  Sparkles,
} from 'lucide-react-native';
import { WRITING_PROMPTS } from '../data/writingPrompts';
import { WRITING_CRITERIA } from '../data/naplanMeta';
import { useProgress } from '../store/storage';
import { SavedWritingDraft, WritingPrompt } from '../types';
import { colors, fonts, MAX_CONTENT_WIDTH, radius, shadows, spacing } from '../theme/tokens';
import { TactileButton } from '../components/TactileButton';
import { triggerSuccess, triggerTap } from '../utils/haptics';

type StudioPhase = 'plan' | 'write' | 'edit';
type WritingMode = 'digital' | 'paper';

const PHASE_META: Record<StudioPhase, { label: string; mins: number; hint: string }> = {
  plan: { label: 'Plan', mins: 5, hint: 'Jot ideas, characters, or 3 strong arguments.' },
  write: { label: 'Write', mins: 30, hint: 'Write smoothly in clear paragraphs.' },
  edit: { label: 'Edit', mins: 5, hint: 'Check spelling, punctuation & sentence variety.' },
};

export const WritingScreen: React.FC = () => {
  const { state, saveDraft } = useProgress();
  const band = state.year <= 5 ? '3-5' : '7-9';
  const prompts = useMemo(
    () => WRITING_PROMPTS.filter((p) => p.yearBand === band),
    [band]
  );

  const [activePrompt, setActivePrompt] = useState<WritingPrompt | null>(null);
  const [phase, setPhase] = useState<StudioPhase>('plan');
  const [writingMode, setWritingMode] = useState<WritingMode>(state.year === 3 ? 'paper' : 'digital');
  const [secondsLeft, setSecondsLeft] = useState(5 * 60);
  const [running, setRunning] = useState(false);
  const [planText, setPlanText] = useState('');
  const [draftText, setDraftText] = useState('');
  const [paperChecks, setPaperChecks] = useState<Record<string, boolean>>({});
  const [selfScores, setSelfScores] = useState<Record<string, number>>({});
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    setActivePrompt(null);
    setRunning(false);
    setWritingMode(state.year === 3 ? 'paper' : 'digital');
  }, [band, state.year]);

  useEffect(() => {
    if (!running || secondsLeft <= 0) return;
    const t = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [running, secondsLeft]);

  const selectPrompt = (prompt: WritingPrompt) => {
    triggerTap(state.hapticsEnabled);
    setActivePrompt(prompt);
    setPhase('plan');
    setWritingMode(state.year === 3 ? 'paper' : 'digital');
    setSecondsLeft(PHASE_META.plan.mins * 60);
    setRunning(false);
    setPlanText('');
    setDraftText('');
    setPaperChecks({});
    setSelfScores({});
    setSavedNotice('');
  };

  const switchPhase = (p: StudioPhase) => {
    setPhase(p);
    setRunning(false);
    setSecondsLeft(PHASE_META[p].mins * 60);
  };

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  };

  if (!activePrompt) {
    return (
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.inner}>
          <Text style={styles.pageTitle}>Writing Studio</Text>
          <Text style={styles.pageSub}>
            Year {state.year} prompts ({band === '3-5' ? 'Years 3 & 5' : 'Years 7 & 9'}). Real NAPLAN gives 5 min to plan, 30 min to write, and 5 min to edit.
          </Text>

          {state.year === 3 && (
            <View style={styles.y3Note}>
              <Feather size={16} color={colors.writingDark} />
              <Text style={styles.y3NoteText}>
                Tip: In the real Year 3 NAPLAN test, Writing is done on paper! Practise planning here or copy your story into a notebook.
              </Text>
            </View>
          )}

          <Text style={styles.sectionTitle}>Choose a Prompt</Text>
          <View style={styles.promptList}>
            {prompts.map((p) => {
              const isPers = p.genre === 'Persuasive';
              const target = p.targetWords[state.year];
              return (
                <Pressable
                  key={p.id}
                  onPress={() => selectPrompt(p)}
                  style={({ pressed }) => [
                    styles.promptCard,
                    pressed && { opacity: 0.9, transform: [{ translateY: 2 }] },
                  ]}
                >
                  <View style={styles.promptTop}>
                    <View
                      style={[
                        styles.genrePill,
                        {
                          backgroundColor: isPers
                            ? colors.readingLight
                            : colors.writingLight,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.genreText,
                          { color: isPers ? colors.reading : colors.writingDark },
                        ]}
                      >
                        {p.genre}
                      </Text>
                    </View>
                    <Text style={styles.wordGuide}>
                      Goal: {target.min}–{target.max} words
                    </Text>
                  </View>
                  <Text style={styles.promptTitle}>{p.title}</Text>
                  <Text style={styles.promptStim} numberOfLines={3}>
                    {p.stimulus}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {state.writingDrafts.length > 0 && (
            <>
              <Text style={[styles.sectionTitle, { marginTop: spacing.xl }]}>
                Saved Drafts ({state.writingDrafts.length})
              </Text>
              {state.writingDrafts.slice(0, 5).map((d) => (
                <View key={d.id} style={styles.draftItem}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.draftTitle}>{d.title}</Text>
                    <Text style={styles.draftMeta}>
                      {d.genre} · {d.wordCount} words · Self-score {d.totalScore}/{d.maxPossible}
                    </Text>
                  </View>
                  <CheckCircle2 size={20} color={colors.success} />
                </View>
              ))}
            </>
          )}
        </View>
      </ScrollView>
    );
  }

  const criteria = WRITING_CRITERIA.filter((c) => c.genres.includes(activePrompt.genre));
  const maxPossible = criteria.reduce((acc, c) => acc + c.maxScore, 0); // 47 Narrative, 48 Persuasive
  const totalScore = criteria.reduce((acc, c) => acc + (selfScores[c.id] ?? 0), 0);
  const wordCount = draftText.trim() ? draftText.trim().split(/\s+/).length : 0;
  const target = activePrompt.targetWords[state.year];
  const planHint =
    activePrompt.genre === 'Persuasive'
      ? 'Jot your opinion, 3 strong reasons, examples & a rebuttal.'
      : 'Jot your orientation, characters, complication & resolution.';

  const handleSave = () => {
    const isPaper = writingMode === 'paper';
    const draft: SavedWritingDraft = {
      id: `draft-${activePrompt.id}-${state.year}-${isPaper ? 'paper' : 'digital'}`,
      promptId: activePrompt.id,
      year: state.year,
      genre: activePrompt.genre,
      title: isPaper ? `[Paper] ${activePrompt.title}` : activePrompt.title,
      planText,
      draftText: isPaper
        ? draftText || '(Completed handwritten response on paper)'
        : draftText,
      wordCount: isPaper && !draftText.trim() ? 0 : wordCount,
      selfScores,
      totalScore,
      maxPossible,
      updatedAt: new Date().toISOString(),
    };
    const res = saveDraft(draft);
    triggerSuccess(state.hapticsEnabled);
    setSavedNotice(`Saved${isPaper ? ' (Paper Mode)' : ''}! +${res.xpEarned} XP earned.`);
    setTimeout(() => setSavedNotice(''), 3500);
  };

  const PAPER_STEPS: Record<StudioPhase, string[]> = {
    plan: [
      'Write a 3-box plan in your notebook (Beginning / Reasons, Middle, Ending).',
      'Jot 4–5 strong vocabulary words you want to use.',
      'Pick one clear point of view (if Persuasive).',
    ],
    write: [
      'Keep steady spacing and clear handwriting you can read back easily.',
      'Skip a line or indent when starting every new paragraph.',
      `Aim calmly for around ${target.min}–${target.max} words before the edit bell.`,
    ],
    edit: [
      'Circle tricky Australian spellings and double-check them.',
      'Verify capital letters, full stops, commas, apostrophes & speech marks.',
      'Upgrade 2 plain words (like “big” or “good”) to stronger verbs or adjectives!',
    ],
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.inner}>
        <View style={styles.backRow}>
          <Pressable onPress={() => setActivePrompt(null)} style={styles.backBtn}>
            <Text style={styles.backText}>← All Prompts</Text>
          </Pressable>
          <View style={[styles.genrePill, { backgroundColor: colors.writingLight }]}>
            <Text style={[styles.genreText, { color: colors.writingDark }]}>
              {activePrompt.genre} · {maxPossible} marks
            </Text>
          </View>
        </View>

        {/* Hybrid Paper + Digital Toggle */}
        <View style={styles.modeToggleWrap}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setWritingMode('paper')}
            style={[
              styles.modeBtn,
              writingMode === 'paper' && styles.modeBtnActive,
            ]}
          >
            <NotebookPen
              size={16}
              color={writingMode === 'paper' ? '#FFFFFF' : colors.inkSoft}
            />
            <Text
              numberOfLines={1}
              style={[
                styles.modeBtnText,
                writingMode === 'paper' && styles.modeBtnTextActive,
              ]}
            >
              Write on Paper
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => setWritingMode('digital')}
            style={[
              styles.modeBtn,
              writingMode === 'digital' && styles.modeBtnActive,
            ]}
          >
            <Keyboard
              size={16}
              color={writingMode === 'digital' ? '#FFFFFF' : colors.inkSoft}
            />
            <Text
              numberOfLines={1}
              style={[
                styles.modeBtnText,
                writingMode === 'digital' && styles.modeBtnTextActive,
              ]}
            >
              Type Digital
            </Text>
          </Pressable>
        </View>
        {state.year <= 5 && (
          <Text style={styles.paperTipNote}>
            {state.year === 3
              ? 'Year 3 NAPLAN Writing is on pen & paper — Paper Mode is pre-selected!'
              : 'Tip: Paper Mode builds handwriting stamina too (Year 5 Writing returns to paper from 2028!).'}
          </Text>
        )}

        {/* Prompt Stimulus */}
        <View style={styles.stimCard}>
          <Text style={styles.stimTitle}>{activePrompt.title}</Text>
          <Text style={styles.stimBody}>{activePrompt.stimulus}</Text>
        </View>

        {/* 3-Phase Official NAPLAN Timer */}
        <View style={styles.timerCard}>
          <View style={styles.phaseTabs}>
            {(['plan', 'write', 'edit'] as StudioPhase[]).map((p) => (
              <Pressable
                key={p}
                onPress={() => switchPhase(p)}
                style={[styles.phaseTab, phase === p && styles.phaseTabActive]}
              >
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={[
                    styles.phaseTabText,
                    phase === p && styles.phaseTabTextActive,
                  ]}
                >
                  {PHASE_META[p].label} ({PHASE_META[p].mins}m)
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.timerRow}>
            <View style={styles.clockDisplay}>
              <Clock size={18} color={colors.writing} />
              <Text style={styles.clockText}>{formatTime(secondsLeft)}</Text>
            </View>
            <View style={styles.timerBtns}>
              <Pressable
                onPress={() => setRunning((r) => !r)}
                style={styles.timerIconBtn}
                accessibilityLabel={running ? 'Pause timer' : 'Start timer'}
              >
                {running ? (
                  <Pause size={18} color="#FFFFFF" />
                ) : (
                  <Play size={18} color="#FFFFFF" />
                )}
              </Pressable>
              <Pressable
                onPress={() => {
                  setRunning(false);
                  setSecondsLeft(PHASE_META[phase].mins * 60);
                }}
                style={[styles.timerIconBtn, { backgroundColor: colors.bgElevated }]}
                accessibilityLabel="Reset timer"
              >
                <RotateCcw size={17} color={colors.inkSoft} />
              </Pressable>
            </View>
          </View>
          <Text style={styles.phaseHint}>
            {phase === 'plan' ? planHint : PHASE_META[phase].hint}
          </Text>
        </View>

        {/* Paper Handwriting Guide OR Digital Editor */}
        {writingMode === 'paper' ? (
          <View style={styles.paperCard}>
            <View style={styles.paperHead}>
              <NotebookPen size={18} color={colors.tealDark} />
              <Text style={styles.editorLabel}>
                Notebook Checklist — {PHASE_META[phase].label} Phase
              </Text>
            </View>
            <Text style={styles.paperDesc}>
              Grab a pen and lined paper, prop this screen beside you for the quiet timer, and tick each step as you go:
            </Text>
            <View style={styles.paperLinesWrap}>
              {PAPER_STEPS[phase].map((step, i) => {
                const key = `${phase}-${i}`;
                const checked = Boolean(paperChecks[key]);
                return (
                  <Pressable
                    key={key}
                    accessibilityRole="button"
                    onPress={() =>
                      setPaperChecks((prev) => ({ ...prev, [key]: !prev[key] }))
                    }
                    style={[styles.paperCheckRow, checked && styles.paperCheckRowDone]}
                  >
                    <View style={[styles.paperCheckBox, checked && styles.paperCheckBoxDone]}>
                      {checked ? <CheckCircle2 size={15} color="#FFFFFF" /> : null}
                    </View>
                    <Text style={[styles.paperCheckText, checked && { textDecorationLine: 'line-through', color: colors.inkMuted }]}>
                      {step}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={styles.paperOptionalLbl}>Optional quick summary note (not required):</Text>
            <TextInput
              value={draftText}
              onChangeText={setDraftText}
              placeholder="e.g. Finished 2 pages on lined paper — enjoyed the ending!"
              placeholderTextColor={colors.inkMuted}
              style={[styles.textArea, { minHeight: 54 }]}
            />
          </View>
        ) : phase === 'plan' ? (
          <View style={styles.editorCard}>
            <Text style={styles.editorLabel}>Planning Scratchpad (not marked)</Text>
            {activePrompt.scaffoldingTips.map((tip, i) => (
              <Text key={i} style={styles.tipItem}>
                • {tip}
              </Text>
            ))}
            <TextInput
              value={planText}
              onChangeText={setPlanText}
              multiline
              textAlignVertical="top"
              placeholder="Brainstorm your hook, main ideas, and strong vocabulary..."
              placeholderTextColor={colors.inkMuted}
              style={[styles.textArea, { minHeight: 150 }]}
            />
          </View>
        ) : (
          <View style={styles.editorCard}>
            <View style={styles.editorHead}>
              <Text style={styles.editorLabel}>
                {phase === 'edit' ? 'Edit & Polish Your Draft' : 'Your Response'}
              </Text>
              <Text
                style={[
                  styles.wordCounter,
                  wordCount >= target.min && { color: colors.successDark },
                ]}
              >
                {wordCount} words (aim {target.min}–{target.max})
              </Text>
            </View>
            <TextInput
              value={draftText}
              onChangeText={setDraftText}
              multiline
              textAlignVertical="top"
              placeholder="Start writing your masterpiece here..."
              placeholderTextColor={colors.inkMuted}
              style={[styles.textArea, { minHeight: 220 }]}
            />
          </View>
        )}

        {/* Interactive 10-Criterion NAPLAN Self-Marking Checklist */}
        <View style={styles.rubricCard}>
          <View style={styles.rubricHead}>
            <Sparkles size={18} color={colors.teal} />
            <Text style={styles.rubricTitle}>10-Criterion Self-Check</Text>
            <View style={styles.scoreBadge}>
              <Text style={styles.scoreBadgeText}>
                {totalScore} / {maxPossible}
              </Text>
            </View>
          </View>
          <Text style={styles.rubricSub}>
            Based on NAPLAN’s 10 official writing criteria. Tap a score for each skill!
          </Text>

          {criteria.map((c) => {
            const val = selfScores[c.id] ?? 0;
            return (
              <View key={c.id} style={styles.critRow}>
                <View style={styles.critTextWrap}>
                  <Text style={styles.critLabel}>{c.label}</Text>
                  <Text style={styles.critDesc}>{c.description}</Text>
                </View>
                <View style={styles.scorePills}>
                  {Array.from({ length: c.maxScore + 1 }, (_, n) => (
                    <Pressable
                      key={n}
                      onPress={() =>
                        setSelfScores((prev) => ({ ...prev, [c.id]: n }))
                      }
                      style={[
                        styles.numPill,
                        val === n && n > 0 && styles.numPillActive,
                        val === n && n === 0 && styles.numPillZero,
                      ]}
                    >
                      <Text
                        style={[
                          styles.numPillText,
                          val === n && n > 0 && { color: '#FFFFFF' },
                        ]}
                      >
                        {n}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            );
          })}
        </View>

        {savedNotice ? (
          <View style={styles.savedBanner}>
            <CheckCircle2 size={18} color={colors.successDark} />
            <Text style={styles.savedText}>{savedNotice}</Text>
          </View>
        ) : null}

        <TactileButton
          label="Save Draft & Earn XP"
          onPress={handleSave}
          fullWidth
          size="lg"
          bg={colors.writing}
          lipColor={colors.writingDark}
          icon={<Save size={18} color="#FFFFFF" />}
        />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: {
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: 48,
  },
  inner: { width: '100%', maxWidth: MAX_CONTENT_WIDTH },
  pageTitle: {
    fontFamily: fonts.display,
    fontSize: 27,
    color: colors.ink,
    marginBottom: 4,
  },
  pageSub: {
    fontFamily: fonts.bodySemi,
    fontSize: 14.5,
    color: colors.inkSoft,
    lineHeight: 21,
    marginBottom: spacing.lg,
  },
  y3Note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.writingLight,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: '#F3D2AE',
    padding: 12,
    marginBottom: spacing.lg,
  },
  y3NoteText: {
    flex: 1,
    fontFamily: fonts.bodySemi,
    fontSize: 13,
    color: colors.writingDark,
    lineHeight: 18,
  },
  sectionTitle: {
    fontFamily: fonts.display,
    fontSize: 19,
    color: colors.ink,
    marginBottom: spacing.md,
  },
  promptList: { gap: 12 },
  promptCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderBottomWidth: 4,
    padding: spacing.lg,
    ...shadows.card,
  },
  promptTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  genrePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  genreText: {
    fontFamily: fonts.bodyExtra,
    fontSize: 11.5,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  wordGuide: {
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    color: colors.inkMuted,
  },
  promptTitle: {
    fontFamily: fonts.displaySemi,
    fontSize: 18,
    color: colors.ink,
    marginBottom: 4,
  },
  promptStim: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.inkSoft,
    lineHeight: 20,
  },
  draftItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 8,
  },
  draftTitle: {
    fontFamily: fonts.displaySemi,
    fontSize: 15,
    color: colors.ink,
  },
  draftMeta: {
    fontFamily: fonts.bodySemi,
    fontSize: 12.5,
    color: colors.inkMuted,
  },
  backRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  backBtn: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: radius.md,
    backgroundColor: colors.bgElevated,
  },
  backText: {
    fontFamily: fonts.bodyExtra,
    fontSize: 13.5,
    color: colors.ink,
  },
  stimCard: {
    backgroundColor: colors.writingLight,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: '#F3CFA6',
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  stimTitle: {
    fontFamily: fonts.display,
    fontSize: 20,
    color: colors.writingDark,
    marginBottom: 6,
  },
  stimBody: {
    fontFamily: fonts.bodySemi,
    fontSize: 14.5,
    color: colors.ink,
    lineHeight: 21,
  },
  timerCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadows.card,
  },
  phaseTabs: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 12,
  },
  phaseTab: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: radius.md,
    backgroundColor: colors.bg,
    alignItems: 'center',
  },
  phaseTabActive: {
    backgroundColor: colors.writing,
  },
  phaseTabText: {
    fontFamily: fonts.bodyExtra,
    fontSize: 12,
    color: colors.inkSoft,
  },
  phaseTabTextActive: {
    color: '#FFFFFF',
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  clockDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  clockText: {
    fontFamily: fonts.mono,
    fontSize: 26,
    fontWeight: '700',
    color: colors.ink,
    fontVariant: ['tabular-nums'],
  },
  timerBtns: { flexDirection: 'row', gap: 8 },
  timerIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.writing,
    alignItems: 'center',
    justifyContent: 'center',
  },
  phaseHint: {
    fontFamily: fonts.bodySemi,
    fontSize: 12.5,
    color: colors.inkMuted,
  },
  editorCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    ...shadows.card,
  },
  editorHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  editorLabel: {
    fontFamily: fonts.displaySemi,
    fontSize: 16,
    color: colors.ink,
    marginBottom: 6,
  },
  wordCounter: {
    fontFamily: fonts.bodyExtra,
    fontSize: 12.5,
    color: colors.inkMuted,
    fontVariant: ['tabular-nums'],
  },
  tipItem: {
    fontFamily: fonts.body,
    fontSize: 13.5,
    color: colors.inkSoft,
    lineHeight: 19,
    marginBottom: 4,
  },
  textArea: {
    marginTop: 8,
    backgroundColor: colors.bg,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    padding: 14,
    fontFamily: fonts.body,
    fontSize: 15.5,
    lineHeight: 23,
    color: colors.ink,
  },
  rubricCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    ...shadows.card,
  },
  rubricHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  rubricTitle: {
    fontFamily: fonts.displaySemi,
    fontSize: 17,
    color: colors.ink,
    flex: 1,
  },
  scoreBadge: {
    backgroundColor: colors.tealLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  scoreBadgeText: {
    fontFamily: fonts.displaySemi,
    fontSize: 14,
    color: colors.tealDark,
    fontVariant: ['tabular-nums'],
  },
  rubricSub: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.inkMuted,
    marginBottom: 14,
  },
  critRow: {
    borderTopWidth: 1,
    borderTopColor: colors.bgElevated,
    paddingVertical: 10,
  },
  critTextWrap: { marginBottom: 8 },
  critLabel: {
    fontFamily: fonts.bodyExtra,
    fontSize: 14,
    color: colors.ink,
  },
  critDesc: {
    fontFamily: fonts.body,
    fontSize: 12.5,
    color: colors.inkMuted,
  },
  scorePills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  numPill: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.bg,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numPillActive: {
    backgroundColor: colors.teal,
    borderColor: colors.tealDark,
  },
  numPillZero: {
    backgroundColor: colors.bgElevated,
    borderColor: colors.borderStrong,
  },
  numPillText: {
    fontFamily: fonts.bodyExtra,
    fontSize: 12.5,
    color: colors.inkSoft,
  },
  savedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.successLight,
    borderRadius: radius.md,
    padding: 12,
    marginBottom: 12,
  },
  savedText: {
    fontFamily: fonts.bodyExtra,
    fontSize: 14,
    color: colors.successDark,
  },
  modeToggleWrap: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: colors.bgElevated,
    borderRadius: radius.lg,
    padding: 4,
    marginBottom: 8,
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radius.md,
  },
  modeBtnActive: {
    backgroundColor: colors.teal,
  },
  modeBtnText: {
    fontFamily: fonts.bodyExtra,
    fontSize: 13.5,
    color: colors.inkSoft,
  },
  modeBtnTextActive: {
    color: '#FFFFFF',
  },
  paperTipNote: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    color: colors.tealDark,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  paperCard: {
    backgroundColor: '#FFFDF7',
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.teal,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    ...shadows.card,
  },
  paperHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  paperDesc: {
    fontFamily: fonts.body,
    fontSize: 13.5,
    color: colors.inkSoft,
    lineHeight: 19,
    marginBottom: 12,
  },
  paperLinesWrap: {
    gap: 8,
    marginBottom: 12,
  },
  paperCheckRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 10,
  },
  paperCheckRowDone: {
    backgroundColor: colors.successLight,
    borderColor: '#B9E2CC',
  },
  paperCheckBox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  paperCheckBoxDone: {
    backgroundColor: colors.success,
    borderColor: colors.successDark,
  },
  paperCheckText: {
    flex: 1,
    fontFamily: fonts.bodySemi,
    fontSize: 13.5,
    color: colors.ink,
    lineHeight: 19,
  },
  paperOptionalLbl: {
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    color: colors.inkMuted,
  },
});
