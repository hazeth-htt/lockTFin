import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Dialog, IconButton, SegmentedControl } from '../design-system';
import type { DailyTaskItem } from '../lib/dailyViewModel';
import { triggerHaptic } from '../lib/haptics';
import { sendDesktopNotification } from '../lib/runtime';
import { StudyCatScene, type StudyCatState } from './StudyCatScene';

type FocusMode = '25' | '50' | 'stopwatch';

interface FocusTimerModalProps {
  open: boolean;
  task: DailyTaskItem | null;
  onClose: () => void;
  onCompleteSession: (minutes: number, markTaskDone: boolean) => void;
}

const MODE_SECONDS: Record<'25' | '50', number> = {
  '25': 25 * 60,
  '50': 50 * 60,
};

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function FocusTimerModal({
  open,
  task,
  onClose,
  onCompleteSession,
}: FocusTimerModalProps) {
  const [mode, setMode] = useState<FocusMode>('25');
  const [running, setRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [finished, setFinished] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const notifiedRef = useRef(false);

  // Reset state whenever modal opens for a new task
  useEffect(() => {
    if (!open) {
      setRunning(false);
      setExpanded(false);
      return;
    }
    setElapsedSeconds(0);
    setFinished(false);
    setRunning(false);
    setExpanded(false);
    notifiedRef.current = false;
  }, [open, task?.key]);

  // Allow Escape to exit expanded fullscreen study view first
  useEffect(() => {
    if (!open || !expanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setExpanded(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, expanded]);

  const targetSeconds = mode === 'stopwatch' ? 0 : MODE_SECONDS[mode];

  useEffect(() => {
    if (!open || !running) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => {
        const next = prev + 1;
        if (targetSeconds > 0 && next >= targetSeconds) {
          setRunning(false);
          setFinished(true);
          triggerHaptic('success');
          if (!notifiedRef.current) {
            notifiedRef.current = true;
            void sendDesktopNotification(
              'LOCK TF IN · Hoàn thành phiên tập trung',
              task ? `Đã xong ${mode} phút cho: ${task.title}` : `Đã xong phiên ${mode} phút!`
            );
          }
          return targetSeconds;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open, running, targetSeconds, mode, task]);

  const displaySeconds = useMemo(() => {
    if (mode === 'stopwatch') return elapsedSeconds;
    return Math.max(0, targetSeconds - elapsedSeconds);
  }, [mode, targetSeconds, elapsedSeconds]);

  const progressRatio = useMemo(() => {
    if (mode === 'stopwatch') {
      return (elapsedSeconds % 60) / 60;
    }
    if (targetSeconds <= 0) return 0;
    return Math.min(1, elapsedSeconds / targetSeconds);
  }, [mode, targetSeconds, elapsedSeconds]);

  const recordedMinutes = Math.max(1, Math.round(elapsedSeconds / 60));

  const catState: StudyCatState = finished
    ? 'finished'
    : running
      ? 'running'
      : elapsedSeconds > 0
        ? 'paused'
        : 'idle';

  const statusText = finished
    ? 'Hoàn thành phiên tập trung!'
    : running
      ? 'Đang Lock In cùng mèo...'
      : elapsedSeconds > 0
        ? 'Đang tạm dừng'
        : 'Sẵn sàng ngồi học cùng bạn';

  const handleModeChange = (next: FocusMode) => {
    setMode(next);
    setRunning(false);
    setElapsedSeconds(0);
    setFinished(false);
    notifiedRef.current = false;
  };

  const handleFinish = (markTaskDone: boolean) => {
    triggerHaptic('success');
    if (elapsedSeconds >= 30 || markTaskDone) {
      onCompleteSession(elapsedSeconds >= 30 ? recordedMinutes : 1, markTaskDone);
    }
    onClose();
  };

  const renderFocusBody = (isExpandedView: boolean) => (
    <div
      className={`flex w-full flex-col items-center ${
        isExpandedView ? 'max-w-[560px] gap-6' : 'gap-4 py-0.5'
      }`}
    >
      {task && (
        <h3
          className={`max-w-full text-center font-semibold leading-snug tracking-[-0.015em] text-[var(--ds-text-primary)] break-words ${
            isExpandedView ? 'text-[26px] sm:text-[30px]' : 'text-[20px] sm:text-[22px]'
          }`}
        >
          {task.title}
        </h3>
      )}

      <SegmentedControl<FocusMode>
        ariaLabel="Chọn chế độ đồng hồ tập trung"
        size="sm"
        value={mode}
        onChange={handleModeChange}
        options={[
          { value: '25', label: '25 phút' },
          { value: '50', label: '50 phút' },
          { value: 'stopwatch', label: 'Bấm giờ' },
        ]}
      />

      {/* Animated Study Cat Companion */}
      <StudyCatScene
        state={catState}
        expanded={isExpandedView}
        onToggleExpand={() => setExpanded((v) => !v)}
      />

      {/* Digital Clock & Sleek Linear Progress */}
      <div className="flex w-full flex-col items-center gap-2">
        <span
          className={`font-semibold leading-none tracking-[-0.03em] tabular-nums text-[var(--ds-text-primary)] ${
            isExpandedView ? 'text-[56px] sm:text-[64px]' : 'text-[44px]'
          }`}
        >
          {formatClock(displaySeconds)}
        </span>
        <span className="text-[12.5px] font-medium text-[var(--ds-text-muted)]">
          {statusText}
        </span>

        <div
          role="progressbar"
          aria-valuenow={Math.round(progressRatio * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
          className={`mt-1 h-[5px] w-full overflow-hidden rounded-full bg-[var(--ds-bg-inset)] ${
            isExpandedView ? 'max-w-[360px]' : 'max-w-[280px]'
          }`}
        >
          <div
            className="h-full rounded-full bg-[var(--ds-accent-strong)] transition-[width] duration-300 ease-out"
            style={{ width: `${Math.round(progressRatio * 100)}%` }}
          />
        </div>
      </div>

      {/* Primary Controls */}
      <div className="flex w-full items-center justify-center gap-2.5">
        {!finished && (
          <Button
            variant="primary"
            size="lg"
            onClick={() => {
              triggerHaptic('light');
              setRunning((v) => !v);
            }}
            className="min-w-[136px]"
          >
            {running ? 'Tạm dừng' : elapsedSeconds > 0 ? 'Tiếp tục' : 'Bắt đầu'}
          </Button>
        )}

        {elapsedSeconds > 0 && (
          <Button
            variant="secondary"
            size="lg"
            onClick={() => {
              setRunning(false);
              setElapsedSeconds(0);
              setFinished(false);
              notifiedRef.current = false;
            }}
          >
            Đặt lại
          </Button>
        )}
      </div>

      {/* Complete & Save Focus Minutes */}
      {(elapsedSeconds >= 30 || finished || task) && (
        <div className="flex w-full flex-wrap items-center justify-center gap-2 border-t border-[var(--ds-border-subtle)] pt-3.5">
          {elapsedSeconds >= 30 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleFinish(false)}
            >
              Lưu {recordedMinutes} phút & Đóng
            </Button>
          )}
          {task && task.status !== 'done' && (
            <Button
              variant="soft"
              size="sm"
              leftIcon="check"
              onClick={() => handleFinish(true)}
            >
              Hoàn thành công việc
            </Button>
          )}
        </div>
      )}
    </div>
  );

  if (!open) return null;

  if (expanded) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Chế độ tập trung toàn màn hình"
        className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-y-auto bg-[var(--ds-bg-canvas)] px-5 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
      >
        <div className="absolute top-[calc(1rem+env(safe-area-inset-top))] right-4 flex items-center gap-2 sm:right-6">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setExpanded(false)}
          >
            Thu gọn
          </Button>
          <IconButton icon="close" label="Đóng chế độ tập trung" onClick={onClose} />
        </div>

        {renderFocusBody(true)}
      </div>
    );
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Chế độ tập trung"
      maxWidth="md"
      mobileSheet
    >
      {renderFocusBody(false)}
    </Dialog>
  );
}
