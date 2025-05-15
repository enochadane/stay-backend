import dayjs from 'dayjs';
import durationPlugin from 'dayjs/plugin/duration';
import utcPlugin from 'dayjs/plugin/utc';
import timezonePlugin from 'dayjs/plugin/timezone';

dayjs.extend(durationPlugin);
dayjs.extend(utcPlugin);
dayjs.extend(timezonePlugin);

dayjs.tz.setDefault('UTC');

export default dayjs;

export const nextDate = (date: string) => dayjs(date).add(1, 'day').format('YYYY-MM-DD');

export const formatSeconds = (seconds: number) => dayjs.duration(seconds, 'seconds').format('hh:mm A');
