import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  BookOpen,
  Calculator as CalcIcon,
  CheckCircle2,
  ChevronRight,
  Clock,
  Lightbulb,
  Lock,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react-native';
import {
  AnsweredItem,
  Difficulty,
  Question,
  QuizSessionConfig,
} from '../types';
import { buildSessionQuestions, getPassageForQuestion, getQuestions } from '../data';
import {
  checkNumericAnswer,
  difficultyLabel,
  nextAdaptiveDifficulty,
  pickNextAdaptiveQuestion,
} from '../utils/adaptive';
import { getQuestionHint } from '../utils/hints';
import { DOMAIN_INFO } from '../data/naplanMeta';
import { useProgress } from '../store/storage';
import { colors, fonts, MAX_CONTENT_WIDTH, radius, shadows, spacing } from '../theme/tokens';
import { TactileButton } from '../components/TactileButton';
import { CalculatorModal } from '../components/CalculatorModal';
import { MathDiagram } from '../components/MathDiagram';
import { SpeakButton } from '../components/SpeakButton';
import { triggerError, triggerSuccess, triggerTap } from '../utils/haptics';

interface QuizScreenProps {
  config: QuizSessionConfig;
  onExit: () => void;
  onFinish: (items: AnsweredItem[]) => void;
}

const LETTERS = ['A', 'B', 'C', 'D'];

export const QuizScreen: React.FC<QuizScreenProps> = ({ config, onExit, onFinish }) => {
  const { state } = useProgress();
  const isAdaptive = config.mode === 'adaptive' && config.domain !== 'reading';

  // Fixed queue for non-adaptive modes (including Reading so passages stay grouped!)
  const fixedQueue = useMemo(
    () => buildSessionQuestions(config.year, config.domain, config.mode, config.questionIds),
    [config]
  );

  // Adaptive pool for adaptive Conventions/Numeracy drills
  const adaptivePool = useMemo(() => {
    if (!isAdaptive) return [];
    const pool = getQuestions(config.year, config.domain);
    return pool;
  }, [isAdaptive, config.year, config.domain]);

  const targetCount = isAdaptive
    ? Math.min(8, adaptivePool.length)
    : fixedQueue.length;

  const [currentIdx, setCurrentIdx] = useState(0);
  const [currentQ, setCurrentQ] = useState<Question | null>(() => {
    if (isAdaptive) {
      return pickNextAdaptiveQuestion(adaptivePool, new Set(), 2);
    }
    return fixedQueue[0] ?? null;
  });
  const usedIdsRef = useRef<Set<string>>(
    new Set(currentQ ? [currentQ.id] : [])
  );
  const [difficulty, setDifficulty] = useState<Difficulty>(2);
  const [answers, setAnswers] = useState<AnsweredItem[]>([]);
  const [streakInQuiz, setStreakInQuiz] = useState(0);

  // Per-question interaction state
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [selectedWord, setSelectedWord] = useState<number | null>(null);
  const [numericText, setNumericText] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const questionStartRef = useRef<number>(Date.now());
  const feedbackShake = useRef(new Animated.Value(0)).current;
  const feedbackPop = useRef(new Animated.Value(1)).current;
  const cardEnter = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    cardEnter.setValue(0);
    Animated.timing(cardEnter, {
      toValue: 1,
      duration: 280,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [currentIdx, cardEnter]);

  // Modals & Timer
  const [showCalc, setShowCalc] = useState(false);
  const [passageModalOpen, setPassageModalOpen] = useState(false);
  const [calcBannerShown, setCalcBannerShown] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(
    config.durationSeconds ?? null
  );

  useEffect(() => {
    if (secondsLeft === null) return;
    if (secondsLeft <= 0) {
      onFinish(answers);
      return;
    }
    const timer = setInterval(() => {
      setSecondsLeft((s) => (s !== null ? Math.max(0, s - 1) : null));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft, answers, onFinish]);

  // Detect entering calculator-allowed section for Year 7 & 9 numeracy
  useEffect(() => {
    if (
      currentQ?.domain === 'numeracy' &&
      (currentQ.year === 7 || currentQ.year === 9) &&
      currentQ.calculatorAllowed === true &&
      !calcBannerShown
    ) {
      setCalcBannerShown(true);
    }
  }, [currentQ, calcBannerShown]);

  if (!currentQ) {
    return (
      <View style={styles.emptyWrap}>
        <Text style={styles.emptyTitle}>No questions found for this mode yet.</Text>
        <TactileButton label="Go Back" onPress={onExit} />
      </View>
    );
  }

  const passage = getPassageForQuestion(currentQ);
  const domainInfo = DOMAIN_INFO[currentQ.domain];
  const progressPct = ((currentIdx + (submitted ? 1 : 0)) / Math.max(1, targetCount)) * 100;

  const canCheck =
    currentQ.kind === 'mcq'
      ? selectedOption !== null
      : currentQ.kind === 'spot_error'
        ? selectedWord !== null
        : numericText.trim().length > 0;

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const handleCheck = () => {
    if (!canCheck || submitted) return;

    let ok = false;
    let userVal = '';

    if (currentQ.kind === 'mcq') {
      ok = selectedOption === currentQ.correctIndex;
      userVal = selectedOption !== null ? currentQ.options[selectedOption] : '';
    } else if (currentQ.kind === 'spot_error') {
      ok = selectedWord === currentQ.errorIndex;
      userVal = selectedWord !== null ? currentQ.sentenceWords[selectedWord] : '';
    } else {
      ok = checkNumericAnswer(numericText, currentQ.answer, currentQ.acceptedAnswers);
      userVal = numericText.trim();
    }

    const elapsed = Date.now() - questionStartRef.current;
    const item: AnsweredItem = {
      questionId: currentQ.id,
      domain: currentQ.domain,
      difficulty: currentQ.difficulty,
      topic: currentQ.topic,
      correct: ok,
      userAnswer: userVal,
      timeMs: elapsed,
    };

    setSubmitted(true);
    setIsCorrect(ok);
    setAnswers((prev) => [...prev, item]);

    if (ok) {
      setStreakInQuiz((s) => s + 1);
      triggerSuccess(state.hapticsEnabled);
      Animated.sequence([
        Animated.spring(feedbackPop, { toValue: 1.03, speed: 35, bounciness: 12, useNativeDriver: true }),
        Animated.spring(feedbackPop, { toValue: 1, speed: 24, bounciness: 8, useNativeDriver: true }),
      ]).start();
    } else {
      setStreakInQuiz(0);
      triggerError(state.hapticsEnabled);
      feedbackShake.setValue(0);
      Animated.sequence([
        Animated.timing(feedbackShake, { toValue: 8, duration: 55, useNativeDriver: true }),
        Animated.timing(feedbackShake, { toValue: -8, duration: 55, useNativeDriver: true }),
        Animated.timing(feedbackShake, { toValue: 5, duration: 50, useNativeDriver: true }),
        Animated.timing(feedbackShake, { toValue: -4, duration: 45, useNativeDriver: true }),
        Animated.timing(feedbackShake, { toValue: 0, duration: 40, useNativeDriver: true }),
      ]).start();
    }
  };

  const handleNext = () => {
    triggerTap(state.hapticsEnabled);
    if (currentIdx + 1 >= targetCount) {
      onFinish(answers);
      return;
    }

    let nextQ: Question | null = null;
    if (isAdaptive) {
      const nextDiff = nextAdaptiveDifficulty(
        difficulty,
        answers.map((a) => a.correct)
      );
      setDifficulty(nextDiff);
      nextQ = pickNextAdaptiveQuestion(adaptivePool, usedIdsRef.current, nextDiff);
    } else {
      nextQ = fixedQueue[currentIdx + 1] ?? null;
    }

    if (!nextQ) {
      onFinish(answers);
      return;
    }

    usedIdsRef.current.add(nextQ.id);
    setCurrentIdx((i) => i + 1);
    setCurrentQ(nextQ);
    setSelectedOption(null);
    setSelectedWord(null);
    setNumericText('');
    setSubmitted(false);
    setIsCorrect(false);
    setShowHint(false);
    questionStartRef.current = Date.now();
  };

  const barMax = currentQ.barChart
    ? Math.max(...currentQ.barChart.items.map((x) => x.value), 1)
    : 1;

  return (
    <View style={styles.container}>
      {/* Top Quiz Header */}
      <View style={styles.topBar}>
        <View style={styles.topBarInner}>
          <Pressable
            onPress={onExit}
            style={styles.exitBtn}
            accessibilityLabel="Exit quiz"
          >
            <X size={21} color={colors.inkSoft} />
          </Pressable>

          <View style={styles.progressWrap}>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${Math.max(4, progressPct)}%`,
                    backgroundColor: domainInfo.color,
                  },
                ]}
              />
            </View>
            <View style={styles.progressMeta}>
              <Text style={styles.metaCount}>
                {currentIdx + 1} / {targetCount}
              </Text>
              {streakInQuiz >= 2 && (
                <View style={styles.streakPill}>
                  <Sparkles size={12} color={colors.goldText} />
                  <Text style={styles.streakText}>{streakInQuiz} in a row!</Text>
                </View>
              )}
              {secondsLeft !== null && (
                <View
                  style={[
                    styles.timerPill,
                    secondsLeft < 60 && { backgroundColor: colors.errorLight },
                  ]}
                >
                  <Clock
                    size={12}
                    color={secondsLeft < 60 ? colors.error : colors.inkSoft}
                  />
                  <Text
                    style={[
                      styles.timerText,
                      secondsLeft < 60 && { color: colors.error },
                    ]}
                  >
                    {formatTimer(secondsLeft)}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>
      </View>

      {/* Main Question Scroll Body */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={[
            styles.inner,
            {
              opacity: cardEnter,
              transform: [
                {
                  translateY: cardEnter.interpolate({
                    inputRange: [0, 1],
                    outputRange: [14, 0],
                  }),
                },
                { translateX: feedbackShake },
                { scale: feedbackPop },
              ],
            },
          ]}
        >
          {/* Tags Row */}
          <View style={styles.tagRow}>
            <View style={[styles.domainChip, { backgroundColor: domainInfo.lightBg }]}>
              <Text style={[styles.domainChipText, { color: domainInfo.color }]}>
                {domainInfo.shortName} · {currentQ.topic}
              </Text>
            </View>
            <View style={styles.diffChip}>
              <Text style={styles.diffChipText}>
                {difficultyLabel(currentQ.difficulty)}
              </Text>
            </View>

            {/* Calculator Allowed / Locked badge for Year 7 & 9 Numeracy */}
            {currentQ.domain === 'numeracy' && (currentQ.year === 7 || currentQ.year === 9) && (
              currentQ.calculatorAllowed ? (
                <Pressable
                  onPress={() => setShowCalc(true)}
                  style={styles.calcBtn}
                  accessibilityLabel="Open calculator"
                >
                  <CalcIcon size={14} color="#FFFFFF" />
                  <Text style={styles.calcBtnText}>Calculator</Text>
                </Pressable>
              ) : (
                <View style={styles.noCalcChip}>
                  <Lock size={12} color={colors.errorDark} />
                  <Text style={styles.noCalcText}>No Calc</Text>
                </View>
              )
            )}
          </View>

          {/* Reading Passage Card (collapsible/peek modal too!) */}
          {passage && (
            <Pressable
              onPress={() => setPassageModalOpen(true)}
              style={styles.passageCard}
            >
              <View style={styles.passageTop}>
                <View style={styles.passageTitleRow}>
                  <BookOpen size={16} color={colors.reading} />
                  <Text style={styles.passageGenre}>{passage.genre}</Text>
                </View>
                <Text style={styles.passageOpenLink}>Expand text</Text>
              </View>
              <Text style={styles.passageTitle}>{passage.title}</Text>
              <Text style={styles.passagePreview} numberOfLines={3}>
                {passage.paragraphs.join(' ')}
              </Text>
            </Pressable>
          )}

          {/* Question Prompt */}
          <Text style={styles.prompt}>{currentQ.prompt}</Text>

          {/* Calm "Need a Hint?" + Read Aloud Row */}
          <View style={styles.hintWrap}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <SpeakButton
                text={
                  currentQ.kind === 'mcq'
                    ? `${currentQ.prompt}. Options: ${currentQ.options.map((o, i) => `${LETTERS[i]}: ${o}`).join('. ')}`
                    : currentQ.kind === 'spot_error'
                      ? `${currentQ.prompt}. ${currentQ.sentenceWords.join(' ')}`
                      : currentQ.prompt
                }
              />
              {!submitted && (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    triggerTap(state.hapticsEnabled);
                    setShowHint((v) => !v);
                  }}
                  style={({ pressed }) => [
                    styles.hintBtn,
                    showHint && styles.hintBtnOpen,
                    pressed && { opacity: 0.82 },
                  ]}
                >
                  <Lightbulb size={15} color={colors.goldText} strokeWidth={2.4} />
                  <Text style={styles.hintBtnText}>
                    {showHint ? 'Hide hint' : 'Need a hint?'}
                  </Text>
                </Pressable>
              )}
            </View>
            {currentQ.domain === 'reading' && (
              <Text style={{ fontFamily: fonts.bodySemi, fontSize: 11.5, color: colors.inkMuted, marginTop: 6 }}>
                Study helper: Read-Aloud is turned off in the real NAPLAN Reading test.
              </Text>
            )}
            {!submitted && showHint && (
              <View style={styles.hintCard}>
                <Text style={styles.hintCardText}>{getQuestionHint(currentQ)}</Text>
              </View>
            )}
          </View>

          {/* Inline SVG Maths Diagram */}
          {currentQ.diagram && <MathDiagram diagram={currentQ.diagram} />}

          {/* Optional Data Table */}
          {currentQ.table && (
            <View style={styles.tableBox}>
              {currentQ.table.caption && (
                <Text style={styles.tableCaption}>{currentQ.table.caption}</Text>
              )}
              <View style={styles.tableHeaderRow}>
                {currentQ.table.headers.map((h, i) => (
                  <Text key={i} style={styles.tableHeaderCell}>
                    {h}
                  </Text>
                ))}
              </View>
              {currentQ.table.rows.map((row, ri) => (
                <View key={ri} style={[styles.tableRow, ri % 2 === 1 && styles.tableRowAlt]}>
                  {row.map((cell, ci) => (
                    <Text key={ci} style={styles.tableCell}>
                      {cell}
                    </Text>
                  ))}
                </View>
              ))}
            </View>
          )}

          {/* Optional Bar Chart */}
          {currentQ.barChart && (
            <View style={styles.chartBox}>
              <Text style={styles.tableCaption}>{currentQ.barChart.title}</Text>
              {currentQ.barChart.items.map((item) => (
                <View key={item.label} style={styles.chartRow}>
                  <Text style={styles.chartLabel}>{item.label}</Text>
                  <View style={styles.chartTrack}>
                    <View
                      style={[
                        styles.chartBar,
                        {
                          width: `${Math.round((item.value / barMax) * 100)}%`,
                          backgroundColor: item.color ?? colors.teal,
                        },
                      ]}
                    />
                  </View>
                  <Text style={styles.chartVal}>{item.value}</Text>
                </View>
              ))}
              {currentQ.barChart.unit && (
                <Text style={styles.chartUnit}>Measured in {currentQ.barChart.unit}</Text>
              )}
            </View>
          )}

          {/* Answer Input Area */}
          {currentQ.kind === 'mcq' && (
            <View style={styles.optionsList}>
              {currentQ.options.map((opt, idx) => {
                const isSel = selectedOption === idx;
                const isRight = idx === currentQ.correctIndex;
                let border: string = colors.border;
                let bg: string = colors.surface;
                let badgeBg: string = colors.bgElevated;
                let badgeColor: string = colors.inkSoft;

                if (!submitted && isSel) {
                  border = domainInfo.color;
                  bg = domainInfo.lightBg;
                  badgeBg = domainInfo.color;
                  badgeColor = '#FFFFFF';
                } else if (submitted && isRight) {
                  border = colors.success;
                  bg = colors.successLight;
                  badgeBg = colors.success;
                  badgeColor = '#FFFFFF';
                } else if (submitted && isSel && !isRight) {
                  border = colors.error;
                  bg = colors.errorLight;
                  badgeBg = colors.error;
                  badgeColor = '#FFFFFF';
                }

                return (
                  <Pressable
                    key={idx}
                    disabled={submitted}
                    onPress={() => {
                      triggerTap(state.hapticsEnabled);
                      setSelectedOption(idx);
                    }}
                    style={({ pressed }) => [
                      styles.optionCard,
                      { borderColor: border, backgroundColor: bg },
                      !submitted && pressed && { transform: [{ scale: 0.99 }] },
                    ]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSel }}
                  >
                    <View style={[styles.letterBadge, { backgroundColor: badgeBg }]}>
                      <Text style={[styles.letterText, { color: badgeColor }]}>
                        {LETTERS[idx]}
                      </Text>
                    </View>
                    <Text style={styles.optionText}>{opt}</Text>
                  </Pressable>
                );
              })}
            </View>
          )}

          {currentQ.kind === 'spot_error' && (
            <View style={styles.wordSentenceBox}>
              <Text style={styles.wordHint}>Tap one word below:</Text>
              <View style={styles.wordWrap}>
                {currentQ.sentenceWords.map((word, idx) => {
                  const isSel = selectedWord === idx;
                  const isErrorWord = idx === currentQ.errorIndex;
                  let bg: string = colors.bg;
                  let border: string = colors.borderStrong;
                  let textColor: string = colors.ink;

                  if (!submitted && isSel) {
                    bg = colors.conventionsLight;
                    border = colors.conventions;
                    textColor = colors.conventionsDark;
                  } else if (submitted && isErrorWord) {
                    bg = colors.successLight;
                    border = colors.success;
                    textColor = colors.successDark;
                  } else if (submitted && isSel && !isErrorWord) {
                    bg = colors.errorLight;
                    border = colors.error;
                    textColor = colors.errorDark;
                  }

                  return (
                    <Pressable
                      key={idx}
                      disabled={submitted}
                      onPress={() => {
                        triggerTap(state.hapticsEnabled);
                        setSelectedWord(idx);
                      }}
                      style={[
                        styles.wordChip,
                        { backgroundColor: bg, borderColor: border },
                      ]}
                    >
                      <Text style={[styles.wordChipText, { color: textColor }]}>
                        {word}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              {submitted && (
                <Text style={styles.correctionNote}>
                  Correct spelling: <Text style={styles.correctionBold}>{currentQ.correction}</Text>
                </Text>
              )}
            </View>
          )}

          {currentQ.kind === 'numeric_input' && (
            <View style={styles.numericCard}>
              <View style={styles.numericRow}>
                {currentQ.unitPrefix && (
                  <Text style={styles.unitText}>{currentQ.unitPrefix}</Text>
                )}
                <View style={styles.numericInputWrap}>
                  <TextInput
                    value={numericText}
                    onChangeText={setNumericText}
                    editable={!submitted}
                    placeholder={currentQ.placeholder ?? 'Type your answer'}
                    placeholderTextColor={colors.inkMuted}
                    keyboardType="decimal-pad"
                    onSubmitEditing={handleCheck}
                    style={[
                      styles.numericInput,
                      submitted && {
                        borderColor: isCorrect ? colors.success : colors.error,
                        backgroundColor: isCorrect ? colors.successLight : colors.errorLight,
                      },
                    ]}
                    accessibilityLabel="Answer input"
                  />
                </View>
                {currentQ.unitSuffix && (
                  <Text style={styles.unitText}>{currentQ.unitSuffix}</Text>
                )}
              </View>
              {submitted && !isCorrect && (
                <Text style={styles.correctReveal}>
                  Correct answer: {currentQ.unitPrefix ?? ''}
                  {currentQ.answer}
                  {currentQ.unitSuffix ? ` ${currentQ.unitSuffix}` : ''}
                </Text>
              )}
            </View>
          )}
        </Animated.View>
      </ScrollView>

      {/* Bottom Action / Feedback Tray */}
      <View
        style={[
          styles.bottomTray,
          submitted && {
            backgroundColor: isCorrect ? colors.successLight : colors.errorLight,
            borderTopColor: isCorrect ? '#A7E2C2' : '#F4BAC0',
          },
        ]}
      >
        <View style={styles.bottomInner}>
          {!submitted ? (
            <TactileButton
              label="Check Answer"
              onPress={handleCheck}
              disabled={!canCheck}
              fullWidth
              size="lg"
              bg={domainInfo.color}
              lipColor={domainInfo.darkColor}
              testID="check-answer-btn"
            />
          ) : (
            <View>
              <View style={styles.feedbackHead}>
                {isCorrect ? (
                  <CheckCircle2 size={26} color={colors.success} />
                ) : (
                  <XCircle size={26} color={colors.error} />
                )}
                <Text
                  style={[
                    styles.feedbackTitle,
                    { color: isCorrect ? colors.successDark : colors.errorDark },
                  ]}
                >
                  {isCorrect
                    ? streakInQuiz >= 3
                      ? 'Brilliant streak! Spot on!'
                      : 'Nice work! Correct!'
                    : 'Not quite — here’s why:'}
                </Text>
              </View>
              <Text style={styles.feedbackBody}>{currentQ.explanation}</Text>
              <TactileButton
                label={currentIdx + 1 >= targetCount ? 'See My Results' : 'Next Question'}
                onPress={handleNext}
                fullWidth
                size="lg"
                bg={isCorrect ? colors.success : colors.error}
                lipColor={isCorrect ? colors.successDark : colors.errorDark}
                icon={<ChevronRight size={19} color="#FFFFFF" />}
                testID="next-question-btn"
              />
            </View>
          )}
        </View>
      </View>

      {/* On-screen NAPLAN Calculator Modal */}
      <CalculatorModal visible={showCalc} onClose={() => setShowCalc(false)} />

      {/* Expanded Reading Passage Modal */}
      <Modal
        visible={passageModalOpen}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setPassageModalOpen(false)}
      >
        <View style={styles.passageModalWrap}>
          <View style={styles.passageModalHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.passageGenre}>{passage?.genre}</Text>
              <Text style={styles.passageModalTitle}>{passage?.title}</Text>
            </View>
            <Pressable
              onPress={() => setPassageModalOpen(false)}
              style={styles.exitBtn}
              accessibilityLabel="Close passage"
            >
              <X size={22} color={colors.ink} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.passageModalScroll}>
            {passage && (
              <View style={{ marginBottom: 14 }}>
                <SpeakButton
                  label="Listen to passage"
                  text={`${passage.title}. ${passage.paragraphs.join(' ')}`}
                />
              </View>
            )}
            {passage?.paragraphs.map((para, i) => (
              <Text key={i} style={styles.passageFullPara}>
                {para}
              </Text>
            ))}
          </ScrollView>
          <View style={styles.passageModalFooter}>
            <TactileButton
              label="Back to Question"
              fullWidth
              onPress={() => setPassageModalOpen(false)}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: colors.bg,
    gap: 16,
  },
  emptyTitle: {
    fontFamily: fonts.displaySemi,
    fontSize: 18,
    color: colors.ink,
  },
  topBar: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
  },
  topBarInner: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  exitBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressWrap: {
    flex: 1,
  },
  progressTrack: {
    height: 11,
    borderRadius: 6,
    backgroundColor: colors.bgElevated,
    overflow: 'hidden',
    marginBottom: 5,
  },
  progressFill: {
    height: '100%',
    borderRadius: 6,
  },
  progressMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  metaCount: {
    fontFamily: fonts.bodyExtra,
    fontSize: 12,
    color: colors.inkMuted,
    fontVariant: ['tabular-nums'],
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.goldLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  streakText: {
    fontFamily: fonts.bodyExtra,
    fontSize: 11.5,
    color: colors.goldText,
  },
  timerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.bgElevated,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
    marginLeft: 'auto',
  },
  timerText: {
    fontFamily: fonts.mono,
    fontSize: 12,
    fontWeight: '700',
    color: colors.inkSoft,
    fontVariant: ['tabular-nums'],
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  inner: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginBottom: spacing.md,
  },
  domainChip: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  domainChipText: {
    fontFamily: fonts.bodyExtra,
    fontSize: 12,
  },
  diffChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.bgElevated,
  },
  diffChipText: {
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    color: colors.inkSoft,
  },
  calcBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.teal,
  },
  calcBtnText: {
    fontFamily: fonts.bodyExtra,
    fontSize: 12,
    color: '#FFFFFF',
  },
  noCalcChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.errorLight,
  },
  noCalcText: {
    fontFamily: fonts.bodyExtra,
    fontSize: 11.5,
    color: colors.errorDark,
  },
  passageCard: {
    backgroundColor: '#FFFDF8',
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.reading,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  passageTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  passageTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  passageGenre: {
    fontFamily: fonts.bodyExtra,
    fontSize: 11.5,
    color: colors.reading,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  passageOpenLink: {
    fontFamily: fonts.bodyExtra,
    fontSize: 12,
    color: colors.reading,
    textDecorationLine: 'underline',
  },
  passageTitle: {
    fontFamily: fonts.displaySemi,
    fontSize: 16,
    color: colors.ink,
    marginBottom: 4,
  },
  passagePreview: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.inkSoft,
    lineHeight: 20,
  },
  prompt: {
    fontFamily: fonts.displaySemi,
    fontSize: 21,
    color: colors.ink,
    lineHeight: 29,
    marginBottom: spacing.lg,
  },
  tableBox: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  tableCaption: {
    fontFamily: fonts.displaySemi,
    fontSize: 14,
    color: colors.ink,
    marginBottom: 8,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    backgroundColor: colors.tealLight,
    borderRadius: radius.sm,
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  tableHeaderCell: {
    flex: 1,
    fontFamily: fonts.bodyExtra,
    fontSize: 13,
    color: colors.tealDark,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  tableRowAlt: {
    backgroundColor: colors.bg,
    borderRadius: 6,
  },
  tableCell: {
    flex: 1,
    fontFamily: fonts.bodySemi,
    fontSize: 13.5,
    color: colors.ink,
    fontVariant: ['tabular-nums'],
  },
  chartBox: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  chartLabel: {
    width: 78,
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    color: colors.ink,
  },
  chartTrack: {
    flex: 1,
    height: 18,
    backgroundColor: colors.bgElevated,
    borderRadius: 9,
    overflow: 'hidden',
  },
  chartBar: {
    height: '100%',
    borderRadius: 9,
  },
  chartVal: {
    width: 28,
    textAlign: 'right',
    fontFamily: fonts.displaySemi,
    fontSize: 14,
    color: colors.ink,
    fontVariant: ['tabular-nums'],
  },
  chartUnit: {
    fontFamily: fonts.body,
    fontSize: 11.5,
    color: colors.inkMuted,
    marginTop: 2,
  },
  optionsList: {
    gap: 10,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderBottomWidth: 4,
    borderRadius: radius.lg,
    padding: 14,
    gap: 12,
    ...shadows.card,
  },
  letterBadge: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterText: {
    fontFamily: fonts.displaySemi,
    fontSize: 15,
  },
  optionText: {
    flex: 1,
    fontFamily: fonts.bodyBold,
    fontSize: 15.5,
    color: colors.ink,
    lineHeight: 22,
  },
  wordSentenceBox: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.lg,
    ...shadows.card,
  },
  wordHint: {
    fontFamily: fonts.bodyBold,
    fontSize: 12.5,
    color: colors.inkMuted,
    marginBottom: 12,
  },
  wordWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  wordChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.md,
    borderWidth: 2,
    borderBottomWidth: 3.5,
  },
  wordChipText: {
    fontFamily: fonts.bodyExtra,
    fontSize: 17,
  },
  correctionNote: {
    marginTop: 14,
    fontFamily: fonts.bodySemi,
    fontSize: 14.5,
    color: colors.inkSoft,
  },
  correctionBold: {
    fontFamily: fonts.displaySemi,
    color: colors.successDark,
  },
  numericCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
    overflow: 'hidden',
    ...shadows.card,
  },
  numericRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    width: '100%',
    maxWidth: 280,
  },
  numericInputWrap: {
    flex: 1,
    minWidth: 0,
  },
  unitText: {
    fontFamily: fonts.displaySemi,
    fontSize: 22,
    color: colors.inkSoft,
    flexShrink: 0,
  },
  numericInput: {
    width: '100%',
    minWidth: 0,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    borderRadius: radius.lg,
    backgroundColor: colors.bg,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontFamily: fonts.displaySemi,
    fontSize: 22,
    color: colors.ink,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  correctReveal: {
    marginTop: 12,
    fontFamily: fonts.bodyExtra,
    fontSize: 15,
    color: colors.successDark,
  },
  bottomTray: {
    backgroundColor: colors.surface,
    borderTopWidth: 1.5,
    borderTopColor: colors.borderStrong,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    alignItems: 'center',
    zIndex: 10,
    ...shadows.floating,
  },
  bottomInner: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
  },
  feedbackHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  feedbackTitle: {
    fontFamily: fonts.display,
    fontSize: 19,
  },
  feedbackBody: {
    fontFamily: fonts.bodySemi,
    fontSize: 14.5,
    color: colors.ink,
    lineHeight: 20,
    marginBottom: 14,
  },
  passageModalWrap: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  passageModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: spacing.lg,
    paddingVertical: 16,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  passageModalTitle: {
    fontFamily: fonts.display,
    fontSize: 20,
    color: colors.ink,
    lineHeight: 25,
  },
  passageModalScroll: {
    padding: spacing.xl,
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
    width: '100%',
  },
  passageFullPara: {
    fontFamily: fonts.body,
    fontSize: 17,
    lineHeight: 28,
    color: colors.ink,
    marginBottom: 16,
  },
  passageModalFooter: {
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  hintWrap: {
    marginBottom: spacing.md,
    alignItems: 'flex-start',
    gap: 8,
  },
  hintBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.goldLight,
    borderWidth: 1.5,
    borderColor: '#F0CF7B',
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  hintBtnOpen: {
    backgroundColor: '#FCE9B8',
  },
  hintBtnText: {
    fontFamily: fonts.bodyExtra,
    fontSize: 12.5,
    color: colors.goldText,
  },
  hintCard: {
    width: '100%',
    backgroundColor: '#FFFBEB',
    borderWidth: 2,
    borderColor: colors.gold,
    borderRadius: radius.md,
    padding: 12,
  },
  hintCardText: {
    fontFamily: fonts.bodySemi,
    fontSize: 14,
    color: colors.ink,
    lineHeight: 20,
  },
});
