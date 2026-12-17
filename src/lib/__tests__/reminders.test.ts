import { pitchColor } from '../music/colors';
import { noteOfTheDay } from '../progress';
import { formatTime, reminderContent, reminderDates } from '../reminders';

// babel-jest hoists these above the imports
jest.mock('expo-notifications', () => ({}));
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: { getItem: jest.fn(async () => null), setItem: jest.fn(async () => {}) },
}));

describe('reminders', () => {
  const now = new Date(2026, 11, 17, 12, 0); // 17 Dec 2026, noon

  it('schedules today when the time is still ahead, then the following days', () => {
    const dates = reminderDates(19, 0, now);
    expect(dates).toHaveLength(14);
    expect(dates[0]).toEqual(new Date(2026, 11, 17, 19, 0));
    expect(dates[1]).toEqual(new Date(2026, 11, 18, 19, 0));
  });

  it('starts tomorrow when today’s time has passed', () => {
    const dates = reminderDates(9, 30, now);
    expect(dates).toHaveLength(13);
    expect(dates[0]).toEqual(new Date(2026, 11, 18, 9, 30));
  });

  it('skips today once the daily goal is met', () => {
    expect(reminderDates(19, 0, now, true)[0]).toEqual(new Date(2026, 11, 18, 19, 0));
  });

  it('crosses month and year boundaries on the calendar, not by adding 24h', () => {
    const dates = reminderDates(19, 0, now);
    expect(dates.at(-1)).toEqual(new Date(2026, 11, 30, 19, 0));
    expect(reminderDates(8, 0, new Date(2026, 11, 31, 7, 0))[1]).toEqual(new Date(2027, 0, 1, 8, 0));
  });

  it('features that day’s Note of the Day', () => {
    const day = new Date(2026, 11, 18, 19, 0);
    const note = pitchColor(noteOfTheDay(day));
    expect(reminderContent(day).title).toBe(`Note of the day: ${note.name}`);
    expect(reminderContent(day).body).toContain(note.character);
  });

  it.each([
    [0, 0, '12:00 AM'],
    [9, 30, '9:30 AM'],
    [12, 0, '12:00 PM'],
    [19, 0, '7:00 PM'],
  ])('formats %i:%i as %s', (h, m, text) => {
    expect(formatTime(h, m)).toBe(text);
  });
});
