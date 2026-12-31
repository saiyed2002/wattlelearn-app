import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  ChevronRight,
  Flame,
  Lightbulb,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  X,
  Zap,
} from 'lucide-react-native';
import { useProgress } from '../store/storage';
import { DOMAIN_INFO, YEAR_LEVELS, getXpLevel } from '../data/naplanMeta';
import { getGuidesForYear, StudyGuide, YEAR_PROFILES } from '../data/studyGuides';
import { getQuestionCount } from '../data';
import { QuizDomain, QuizSessionConfig, TabRoute, YearLevel } from '../types';
import { colors, fonts, MAX_CONTENT_WIDTH, radius, shadows, spacing } from '../theme/tokens';
import { ProgressRing } from '../components/ProgressRing';
import { TactileButton } from '../components/TactileButton';
import { SpeakButton } from '../components/SpeakButton';
import { BotanicalBackdrop } from '../components/BotanicalBackdrop';
import { AnimatedMascot } from '../components/AnimatedMascot';
import { QuestPath } from '../components/QuestPath';
import { FadeSlideIn } from '../components/FadeSlideIn';
import { triggerTap } from '../utils/haptics';

interface HomeScreenProps {
  onStartQuiz: (config: QuizSessionConfig) => void;
  onNavigate: (tab: TabRoute) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({ onStartQuiz, onNavigate }) => {
  const { width } = useWindowDimensions();
  const isCompact = width < 480;
  const { state, setYear } = useProgress();
  const lvl = getXpLevel(state.xp);
  const dailyPct = Math.min(1, state.todayCount / Math.max(1, state.dailyGoal));
  const goalMet = state.todayCount >= state.dailyGoal;
  const profile = YEAR_PROFILES[state.year];
  const guides = getGuidesForYear(state.year);

  const [activeGuide, setActiveGuide] = useState<StudyGuide | null>(null);
  const [switchBanner, setSwitchBanner] = useState<string | null>(null);
  const swapAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    swapAnim.setValue(0.9);
    Animated.spring(swapAnim, {
      toValue: 1,
      speed: 22,
      bounciness: 6,
      useNativeDriver: true,
    }).start();
  }, [state.year, swapAnim]);

  const greeting = state.studentName ? `G’day, ${state.studentName}!` : 'G’day, explorer!';

  const handleYear = (y: YearLevel) => {
    if (y === state.year) return;
    triggerTap(state.hapticsEnabled);
    setYear(y);
    const yp = YEAR_PROFILES[y];
    const totalQs =
      getQuestionCount(y, 'reading') +
      getQuestionCount(y, 'conventions') +
      getQuestionCount(y, 'numeracy');
    setSwitchBanner(`Year ${y} (${yp.ages}) · ${totalQs} Qs · ${yp.writingFormat}`);
    setTimeout(() => {
      setSwitchBanner((curr) => (curr?.startsWith(`Year ${y}`) ? null : curr));
    }, 3000);
  };

  const handleDailyMix = () => {
    triggerTap(state.hapticsEnabled);
    onStartQuiz({
      mode: 'daily',
      domain: 'mixed',
      year: state.year,
      title: `Year ${state.year} Daily Quest`,
    });
  };

  const handleMistakes = () => {
    triggerTap(state.hapticsEnabled);
    onStartQuiz({
      mode: 'mistakes',
      domain: 'mixed',
      year: state.year,
      title: `Review ${state.mistakeIds.length} Missed`,
      questionIds: state.mistakeIds.slice(0, 10),
    });
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Full-bleed sunlit eucalyptus botanical hero */}
      <View style={styles.heroBand}>
        <BotanicalBackdrop variant="teal" height={isCompact ? 345 : 300} />

        <View style={styles.heroInner}>
          {/* Brand + Streak/XP Bar */}
          <View style={styles.topRow}>
            <View>
              <Text style={[styles.brandName, isCompact && { fontSize: 21 }]}>
                WattleLearn
              </Text>
              <Text style={styles.brandTag}>100% Free NAPLAN Quest</Text>
            </View>

            <View style={styles.statsPills}>
              <View style={[styles.statPill, { backgroundColor: 'rgba(255,243,230,0.96)' }]}>
                <Flame
                  size={15}
                  color={colors.writing}
                  fill={state.streak > 0 ? colors.writing : 'transparent'}
                />
                <Text style={[styles.statText, { color: colors.writingDark }]}>
                  {state.streak}
                </Text>
              </View>
              <View style={[styles.statPill, { backgroundColor: 'rgba(255,245,218,0.96)' }]}>
                <Star size={15} color={colors.goldDark} fill={colors.gold} />
                <Text style={[styles.statText, { color: colors.goldText }]}>
                  {state.xp} XP
                </Text>
              </View>
            </View>
          </View>

          {/* Year Level Selector */}
          <View style={styles.yearRow} accessibilityRole="tablist">
            {YEAR_LEVELS.map((y) => {
              const active = state.year === y;
              return (
                <Pressable
                  key={y}
                  onPress={() => handleYear(y)}
                  style={({ pressed }) => [
                    styles.yearChip,
                    active && styles.yearChipActive,
                    pressed && { opacity: 0.85 },
                  ]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`Select Year ${y}`}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.yearChipText,
                      isCompact && { fontSize: 13 },
                      active && styles.yearChipTextActive,
                    ]}
                  >
                    Year {y}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {switchBanner && (
            <View style={styles.switchToast}>
              <Sparkles size={13} color={colors.goldText} />
              <Text style={styles.switchToastText} numberOfLines={1}>
                {switchBanner}
              </Text>
            </View>
          )}

          {/* Hero Greeting + Living Roo */}
          <Animated.View
            style={[
              styles.heroContent,
              isCompact && { flexDirection: 'column', alignItems: 'stretch', gap: 14 },
              {
                opacity: swapAnim,
                transform: [
                  {
                    translateY: swapAnim.interpolate({
                      inputRange: [0.9, 1],
                      outputRange: [6, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, flex: 1 }}>
              <View style={{ flex: 1 }}>
                <View style={styles.levelBadge}>
                  <Sparkles size={11} color={colors.goldText} />
                  <Text style={styles.levelBadgeText}>
                    Lv.{lvl.current.level} {lvl.current.title} · {profile.ages}
                  </Text>
                </View>
                <Text style={[styles.heroTitle, isCompact && { fontSize: 25 }]}>
                  {greeting}
                </Text>
                <Text style={styles.heroSub} numberOfLines={2}>
                  {profile.headline}
                </Text>
              </View>

              <AnimatedMascot
                size={isCompact ? 76 : 92}
                mood="idle"
                ringColor={colors.gold}
                haloColor="rgba(255,255,255,0.22)"
                onPress={() => triggerTap(state.hapticsEnabled)}
              />
            </View>

            <View style={isCompact ? { width: '100%' } : { alignSelf: 'flex-start' }}>
              <TactileButton
                label="Start Daily Quest"
                onPress={handleDailyMix}
                bg={colors.gold}
                lipColor={colors.goldDark}
                textColor={colors.ink}
                icon={<Zap size={17} color={colors.ink} fill={colors.ink} />}
                fullWidth={isCompact}
                size="md"
              />
            </View>
          </Animated.View>
        </View>
      </View>

      {/* Main Content Overlapping Hero Bottom */}
      <View style={styles.mainInner}>
        {/* Floating Daily Goal & Level Progress Card */}
        <FadeSlideIn delay={60} style={styles.goalCard}>
          <ProgressRing
            size={64}
            strokeWidth={7}
            progress={dailyPct}
            color={goalMet ? colors.success : colors.teal}
            trackColor={colors.bgElevated}
          >
            <Text style={styles.ringVal}>
              {state.todayCount}/{state.dailyGoal}
            </Text>
          </ProgressRing>

          <View style={styles.goalInfo}>
            <Text style={styles.goalTitle}>
              {goalMet ? 'Daily Goal Complete!' : 'Today’s Calm Goal'}
            </Text>
            <Text style={styles.goalSub}>
              {lvl.next.minXp - state.xp > 0
                ? `${lvl.next.minXp - state.xp} XP to Lv.${lvl.next.level} ${lvl.next.title}`
                : 'Outback Legend achieved!'}
            </Text>
            <View style={styles.xpTrack}>
              <View
                style={[
                  styles.xpFill,
                  { width: `${Math.round(lvl.progress * 100)}%` },
                ]}
              />
            </View>
          </View>
        </FadeSlideIn>

        {/* Optional Review Mistakes Banner */}
        {state.mistakeIds.length > 0 && (
          <FadeSlideIn delay={110}>
            <Pressable
              onPress={handleMistakes}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.mistakeBanner,
                pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] },
              ]}
            >
              <View style={styles.mistakeIcon}>
                <RotateCcw size={18} color={colors.conventions} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.mistakeTitle}>
                  Fix {state.mistakeIds.length} tricky question{state.mistakeIds.length > 1 ? 's' : ''}
                </Text>
                <Text style={styles.mistakeSub}>
                  Turn missed questions into mastered XP!
                </Text>
              </View>
              <ChevronRight size={19} color={colors.conventionsDark} />
            </Pressable>
          </FadeSlideIn>
        )}

        {/* Signature Winding Stepping-Stone Quest Map */}
        <FadeSlideIn delay={140} style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>Year {state.year} Quest Trail</Text>
          <Text style={styles.sectionHint}>Official NAPLAN order</Text>
        </FadeSlideIn>

        <FadeSlideIn delay={180} style={styles.pathCard}>
          <QuestPath
            state={state}
            onStartQuiz={onStartQuiz}
            onNavigate={onNavigate}
          />
        </FadeSlideIn>

        {/* Study Guides Section */}
        <FadeSlideIn delay={220} style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>Mini Study Guides</Text>
          <Text style={styles.sectionHint}>Learn before you quiz</Text>
        </FadeSlideIn>

        <FadeSlideIn delay={260} style={styles.guideList}>
          {guides.map((g) => {
            const info = DOMAIN_INFO[g.domain];
            return (
              <Pressable
                key={g.id}
                accessibilityRole="button"
                onPress={() => {
                  triggerTap(state.hapticsEnabled);
                  setActiveGuide(g);
                }}
                style={({ pressed }) => [
                  styles.guideCard,
                  pressed && { opacity: 0.9, transform: [{ translateY: 1 }] },
                ]}
              >
                <View style={[styles.guideIconBox, { backgroundColor: info.lightBg }]}>
                  <Lightbulb size={20} color={info.color} strokeWidth={2.3} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.guideMetaRow}>
                    <Text style={[styles.guideDomain, { color: info.color }]}>
                      {info.shortName}
                    </Text>
                    <Text style={styles.guideTime}>{g.readMinutes} min read</Text>
                  </View>
                  <Text style={styles.guideTitle}>{g.title}</Text>
                </View>
                <ChevronRight size={18} color={colors.inkMuted} />
              </Pressable>
            );
          })}
        </FadeSlideIn>

        {/* Brand Promise Footer */}
        <View style={styles.footerCard}>
          <ShieldCheck size={16} color={colors.teal} />
          <Text style={styles.footerText}>
            Australian Curriculum v9.0 aligned · Independent of ACARA
          </Text>
        </View>
      </View>

      {/* Interactive Study Guide Reader Modal */}
      <Modal
        visible={activeGuide !== null}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setActiveGuide(null)}
      >
        {activeGuide && (() => {
          const info = DOMAIN_INFO[activeGuide.domain];
          return (
            <View style={styles.guideModalWrap}>
              <View style={styles.guideModalHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.guideModalKicker, { color: info.color }]}>
                    Year {activeGuide.year} · {info.name}
                  </Text>
                  <Text style={styles.guideModalTitle}>{activeGuide.title}</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close study guide"
                  onPress={() => setActiveGuide(null)}
                  style={styles.guideCloseBtn}
                >
                  <X size={21} color={colors.ink} />
                </Pressable>
              </View>

              <ScrollView contentContainerStyle={styles.guideModalScroll}>
                <SpeakButton
                  label="Listen to guide"
                  text={`${activeGuide.title}. ${activeGuide.summary} Key rules: ${activeGuide.keyRules.join('. ')}. Watch out: ${activeGuide.commonTrap}`}
                />
                <Text style={styles.guideSummary}>{activeGuide.summary}</Text>

                <View style={styles.guideSectionBox}>
                  <Text style={styles.guideSectionTitle}>Key Rules to Remember</Text>
                  {activeGuide.keyRules.map((rule, i) => (
                    <View key={i} style={styles.guideRuleRow}>
                      <View style={[styles.guideBullet, { backgroundColor: info.color }]} />
                      <Text style={styles.guideRuleText}>{rule}</Text>
                    </View>
                  ))}
                </View>

                <View
                  style={[
                    styles.guideExampleBox,
                    { borderWidth: 4, borderColor: info.color, backgroundColor: info.lightBg },
                  ]}
                >
                  <Text style={[styles.guideExampleLabel, { color: info.darkColor }]}>
                    {activeGuide.example.label}
                  </Text>
                  <Text style={styles.guideExampleText}>{activeGuide.example.content}</Text>
                  {activeGuide.example.note ? (
                    <Text style={styles.guideExampleNote}>{activeGuide.example.note}</Text>
                  ) : null}
                </View>

                <View style={styles.guideTrapBox}>
                  <Text style={styles.guideTrapLabel}>Watch Out For This Trap</Text>
                  <Text style={styles.guideTrapText}>{activeGuide.commonTrap}</Text>
                </View>
              </ScrollView>

              <View style={styles.guideModalFooter}>
                <TactileButton
                  label={
                    activeGuide.domain === 'writing'
                      ? `Open Year ${activeGuide.year} Writing Studio`
                      : `Practise Year ${activeGuide.year} ${info.shortName}`
                  }
                  bg={info.color}
                  lipColor={info.darkColor}
                  fullWidth
                  size="lg"
                  onPress={() => {
                    const targetDomain = activeGuide.domain;
                    const yr = activeGuide.year;
                    setActiveGuide(null);
                    if (targetDomain === 'writing') {
                      onNavigate('write');
                    } else {
                      onStartQuiz({
                        mode: 'adaptive',
                        domain: targetDomain as QuizDomain,
                        year: yr,
                        title: `Year ${yr} ${info.shortName} Quest`,
                      });
                    }
                  }}
                />
              </View>
            </View>
          );
        })()}
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingBottom: 28 },
  heroBand: {
    width: '100%',
    position: 'relative',
    alignItems: 'center',
    paddingBottom: 46,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    overflow: 'hidden',
  },
  heroInner: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  brandName: {
    fontFamily: fonts.display,
    fontSize: 23,
    color: '#FFFFFF',
    lineHeight: 26,
  },
  brandTag: {
    fontFamily: fonts.bodyBold,
    fontSize: 11.5,
    color: 'rgba(255,255,255,0.85)',
  },
  statsPills: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radius.pill,
    ...shadows.card,
  },
  statText: {
    fontFamily: fonts.bodyExtra,
    fontSize: 13.5,
  },
  yearRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  yearChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  yearChipActive: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
  yearChipText: {
    fontFamily: fonts.displaySemi,
    fontSize: 14,
    color: 'rgba(255,255,255,0.95)',
  },
  yearChipTextActive: {
    color: colors.tealDark,
  },
  switchToast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: colors.goldLight,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 5,
    marginBottom: 10,
  },
  switchToastText: {
    fontFamily: fonts.bodyExtra,
    fontSize: 11.5,
    color: colors.goldText,
  },
  heroContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginTop: 4,
  },
  levelBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.goldLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    marginBottom: 8,
  },
  levelBadgeText: {
    fontFamily: fonts.bodyExtra,
    fontSize: 11,
    color: colors.goldText,
  },
  heroTitle: {
    fontFamily: fonts.display,
    fontSize: 28,
    color: '#FFFFFF',
    lineHeight: 32,
  },
  heroSub: {
    fontFamily: fonts.bodySemi,
    fontSize: 13.5,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 4,
    lineHeight: 19,
  },
  mainInner: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
    paddingHorizontal: spacing.lg,
    marginTop: -28,
  },
  goalCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: 14,
    ...shadows.floating,
  },
  ringVal: {
    fontFamily: fonts.displaySemi,
    fontSize: 14,
    color: colors.ink,
  },
  goalInfo: { flex: 1 },
  goalTitle: {
    fontFamily: fonts.displaySemi,
    fontSize: 16.5,
    color: colors.ink,
  },
  goalSub: {
    fontFamily: fonts.bodySemi,
    fontSize: 12.5,
    color: colors.inkSoft,
    marginTop: 2,
    marginBottom: 8,
  },
  xpTrack: {
    height: 9,
    borderRadius: radius.pill,
    backgroundColor: colors.bgElevated,
    overflow: 'hidden',
  },
  xpFill: {
    height: '100%',
    borderRadius: radius.pill,
    backgroundColor: colors.gold,
  },
  mistakeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.conventionsLight,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: '#F3C5CE',
    padding: 14,
    marginBottom: 14,
  },
  mistakeIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mistakeTitle: {
    fontFamily: fonts.displaySemi,
    fontSize: 14.5,
    color: colors.conventionsDark,
  },
  mistakeSub: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    color: colors.inkSoft,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: 12,
    marginBottom: 10,
  },
  sectionTitle: {
    fontFamily: fonts.display,
    fontSize: 20,
    color: colors.ink,
  },
  sectionHint: {
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    color: colors.inkMuted,
  },
  pathCard: {
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingTop: 18,
    paddingBottom: 24,
    paddingHorizontal: 10,
    marginBottom: 10,
    overflow: 'hidden',
    ...shadows.card,
  },
  pathBottomSpacer: {
    height: 46,
  },
  guideList: {
    gap: 10,
    marginBottom: 16,
  },
  guideCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 14,
    ...shadows.card,
  },
  guideIconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  guideDomain: {
    fontFamily: fonts.bodyExtra,
    fontSize: 11.5,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  guideTime: {
    fontFamily: fonts.bodySemi,
    fontSize: 11.5,
    color: colors.inkMuted,
  },
  guideTitle: {
    fontFamily: fonts.displaySemi,
    fontSize: 15,
    color: colors.ink,
    marginTop: 1,
  },
  footerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 14,
    paddingHorizontal: 12,
  },
  footerText: {
    fontFamily: fonts.bodyBold,
    fontSize: 11.5,
    color: colors.inkMuted,
    textAlign: 'center',
    flexShrink: 1,
  },
  guideModalWrap: { flex: 1, backgroundColor: colors.bg },
  guideModalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingHorizontal: spacing.lg,
    paddingTop: 22,
    paddingBottom: 14,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  guideModalKicker: {
    fontFamily: fonts.bodyExtra,
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  guideModalTitle: {
    fontFamily: fonts.display,
    fontSize: 22,
    color: colors.ink,
    marginTop: 2,
  },
  guideCloseBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideModalScroll: {
    padding: spacing.lg,
    gap: 16,
    paddingBottom: 28,
  },
  guideSummary: {
    fontFamily: fonts.bodySemi,
    fontSize: 15.5,
    color: colors.inkSoft,
    lineHeight: 23,
  },
  guideSectionBox: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: 10,
  },
  guideSectionTitle: {
    fontFamily: fonts.displaySemi,
    fontSize: 16,
    color: colors.ink,
  },
  guideRuleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  guideBullet: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 7,
  },
  guideRuleText: {
    flex: 1,
    fontFamily: fonts.bodySemi,
    fontSize: 14.5,
    color: colors.ink,
    lineHeight: 21,
  },
  guideExampleBox: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: 6,
  },
  guideExampleLabel: {
    fontFamily: fonts.bodyExtra,
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  guideExampleText: {
    fontFamily: fonts.bodyBold,
    fontSize: 15,
    color: colors.ink,
    lineHeight: 22,
  },
  guideExampleNote: {
    fontFamily: fonts.bodySemi,
    fontSize: 13.5,
    color: colors.inkSoft,
    lineHeight: 20,
  },
  guideTrapBox: {
    backgroundColor: colors.warningLight,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: '#F2C99A',
    padding: spacing.lg,
    gap: 4,
  },
  guideTrapLabel: {
    fontFamily: fonts.bodyExtra,
    fontSize: 12,
    color: colors.warning,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  guideTrapText: {
    fontFamily: fonts.bodySemi,
    fontSize: 14,
    color: colors.ink,
    lineHeight: 20,
  },
  guideModalFooter: {
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
