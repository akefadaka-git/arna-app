export function isDashboardRequestCurrent(sequence, currentSequence, signal) {
  return sequence === currentSequence && signal?.aborted !== true;
}
