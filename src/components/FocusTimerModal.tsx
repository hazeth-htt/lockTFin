import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Dialog, SegmentedControl } from '../design-system';
import type { DailyTaskItem } from '../lib/dailyViewModel';
import { triggerHaptic } from '../lib/haptics';
import { sendDesktopNotification } from '../lib/runtime';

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
  const notifiedRef = useRef(false);

  // Reset state whenever modal opens for a new task
  useEffect(() => {
    if (!open) {
      setRunning(false);
      return;
    }
    setElapsedSeconds(0);
    setFinished(false);
    setRunning(false);
    notifiedRef.current = false;
  }, [open, task?.key]);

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

  const radius = 78;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progressRatio);
  const recordedMinutes = Math.max(1, Math.round(elapsedSeconds / 60));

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

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Chế độ tập trung"
      maxWidth="sm"
      mobileSheet
    >
      <div className="flex flex-col items-center gap-5 py-1">
        {task && (
          <h3 className="max-w-full text-center text-[22px] font-semibold leading-snug tracking-[-0.015em] text-[var(--ds-text-primary)] break-words">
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

        {/* Circular Timer Ring */}
        <div className="relative flex h-[190px] w-[190px] items-center justify-center">
          <svg className="h-full w-full -rotate-90" viewBox="0 0 180 180">
            <circle
              cx="90"
              cy="90"
              r={radius}
              fill="none"
              stroke="var(--ds-bg-inset)"
              strokeWidth="7"
            />
            <circle
              cx="90"
              cy="90"
              r={radius}
              fill="none"
              stroke="var(--ds-accent-strong)"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-[stroke-dashoffset] duration-300 ease-out"
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[40px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-[var(--ds-text-primary)]">
              {formatClock(displaySeconds)}
            </span>
            <span className="mt-1.5 text-[12px] font-medium text-[var(--ds-text-muted)]">
              {finished
                ? 'Đã hết giờ!'
                : running
                  ? 'Đang Lock In...'
                  : elapsedSeconds > 0
                    ? 'Đang tạm dừng'
                    : 'Sẵn sàng'}
            </span>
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
    </Dialog>
  );
}
