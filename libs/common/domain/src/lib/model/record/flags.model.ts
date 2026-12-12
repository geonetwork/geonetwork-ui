export const RECORD_FLAGS = ['IS_REFERENCE_DATASET'] as const
export type RecordFlag = (typeof RECORD_FLAGS)[number]
