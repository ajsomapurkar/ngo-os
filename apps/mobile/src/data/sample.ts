/**
 * SAMPLE DATA for features whose backend is not built yet (see docs/BUILD_PLAN.md).
 * Every screen that shows it marks it with a "Sample data" tag, and each list has one
 * typed source here, so swapping in a real API call is a one-file change.
 */

export interface RouteStop {
  id: string;
  order: number;
  time: string;
  title: string;
  caseCode: string;
  distanceKm: number;
  done: boolean;
  lat: number;
  lng: number;
}

export const SAMPLE_ROUTE: RouteStop[] = [
  { id: 'r1', order: 1, time: '09:30', title: 'Home visit', caseCode: 'DS-0011', distanceKm: 0.8, done: true, lat: 15.873, lng: 74.494 },
  { id: 'r2', order: 2, time: '10:30', title: 'Medicine check-in', caseCode: 'DS-0005', distanceKm: 1.9, done: true, lat: 15.862, lng: 74.508 },
  { id: 'r3', order: 3, time: '11:30', title: 'Home visit', caseCode: 'DS-0014', distanceKm: 1.2, done: false, lat: 15.852, lng: 74.521 },
  { id: 'r4', order: 4, time: '13:00', title: 'School follow-up', caseCode: 'DS-0009', distanceKm: 3.0, done: false, lat: 15.866, lng: 74.536 },
];

export interface TriageItem {
  id: string;
  title: string;
  caseCode: string;
  worker: string;
  severity: 'urgent' | 'review';
  action: 'Reassign' | 'Confirm' | 'Review';
}

export const SAMPLE_TRIAGE: TriageItem[] = [
  { id: 't1', title: 'Missed 2 follow-ups', caseCode: 'DS-0002', worker: 'Asha K.', severity: 'urgent', action: 'Reassign' },
  { id: 't2', title: 'Urgent at intake', caseCode: 'DS-0019', worker: 'Meena S.', severity: 'urgent', action: 'Confirm' },
  { id: 't3', title: 'Offline edit conflict', caseCode: 'DS-0007', worker: 'two versions', severity: 'review', action: 'Review' },
];

export const SAMPLE_TEAM = [
  { name: 'Asha K.', done: 2, planned: 5 },
  { name: 'Meena S.', done: 3, planned: 4 },
  { name: 'Kiran P.', done: 6, planned: 6 },
];

export interface Program {
  id: string;
  name: string;
  metricLabel: string;
  value: number;
  target: number;
  detail: string;
}

export const SAMPLE_PROGRAMS: Program[] = [
  { id: 'p1', name: 'Health follow-ups', metricLabel: 'on time', value: 91, target: 85, detail: '640 visits' },
  { id: 'p2', name: 'School support', metricLabel: 'attending', value: 72, target: 80, detail: '210 children' },
  { id: 'p3', name: 'Livelihoods', metricLabel: 'cases closed', value: 64, target: 60, detail: '96 families' },
];

export const SAMPLE_REACH = { total: 1284, changePct: 12, period: 'Jul–Sep', months: [34, 42, 40, 52, 72] };

export interface AdminTask {
  id: string;
  text: string;
  tone: 'urgent' | 'warning' | 'info';
  action?: string;
}

export const SAMPLE_ADMIN = {
  activeStaff: 18,
  openInvites: 3,
  tasks: [
    { id: 'a1', text: '2 invites expire in 3 days', tone: 'urgent', action: 'Resend' },
    { id: 'a2', text: 'Publish Q3 impact to profile?', tone: 'warning', action: 'Review' },
    { id: 'a3', text: 'Case export by Priya N. · today', tone: 'info' },
  ] as AdminTask[],
};

/** A bundled asset (require) or a file/URL. Both Image and the video player accept either. */
export type MediaSource = number | { uri: string };

export interface PostMedia {
  id: string;
  kind: 'photo' | 'video';
  source: MediaSource;
  width: number;
  height: number;
  /** Read by screen readers. */
  alt: string;
  /** Videos only, in seconds. */
  durationSec?: number;
}

export type PostType = 'Update' | 'Poll' | 'Event' | 'Opportunity' | 'Idea';

export interface Post {
  id: string;
  author: string;
  initials: string;
  color: string;
  verified: boolean;
  type: PostType;
  category: string;
  time: string;
  text: string;
  impact?: string;
  media?: PostMedia[];
  likes: number;
  comments: number;
  following: boolean;
}

export const SAMPLE_POSTS: Post[] = [
  {
    id: 'p1', author: 'Sahaya Learning Trust', initials: 'SL', color: '#D4F36B', verified: true, type: 'Update', category: 'Education',
    time: '1h', text: 'Reading circles now run in 6 villages. Thanks to @belagaviseva for the space. Kannada-speaking volunteers welcome.',
    impact: '412 learners reached',
    media: [{ id: 'm1', kind: 'photo', source: require('../../assets/sample/reading-circle.jpg'), width: 1080, height: 1350, alt: 'Books laid out on a mat for a reading circle' }],
    likes: 128, comments: 24, following: true,
  },
  {
    id: 'p2', author: 'Belagavi Seva Network', initials: 'BS', color: '#FFE58A', verified: true, type: 'Opportunity', category: 'Grants',
    time: '3h', text: 'Rural education fund for NGOs in Belagavi district. Closes 15 Dec.', likes: 56, comments: 9, following: false,
  },
  {
    id: 'p3', author: 'Nirmal Water Trust', initials: 'NW', color: '#BDE3FF', verified: true, type: 'Event', category: 'WASH',
    time: '1d', text: 'Clean water day this Sunday in Kakati. Volunteers needed for registration.', impact: '2,100 water tests done',
    media: [{ id: 'm2', kind: 'photo', source: require('../../assets/sample/water-day.jpg'), width: 1080, height: 1080, alt: 'Water tank with three taps' }],
    likes: 41, comments: 6, following: true,
  },
  {
    id: 'p4', author: 'Hasiru Belagavi', initials: 'HB', color: '#C8F7C5', verified: true, type: 'Update', category: 'Environment',
    time: '2d', text: 'Planted 300 saplings with the village youth group, then ran a health camp in the same school ground.',
    media: [
      { id: 'm3', kind: 'video', source: require('../../assets/sample/planting-drive.mp4'), width: 720, height: 900, durationSec: 6, alt: 'Short video: saplings growing in rows' },
      { id: 'm4', kind: 'photo', source: require('../../assets/sample/saplings.jpg'), width: 1080, height: 1350, alt: 'Rows of young saplings in a field' },
      { id: 'm5', kind: 'photo', source: require('../../assets/sample/health-camp.jpg'), width: 1080, height: 1080, alt: 'Health camp tent with a red cross' },
    ],
    impact: '300 saplings planted', likes: 87, comments: 12, following: false,
  },
];

export const SAMPLE_STORIES = [
  { id: 's1', initials: 'SL', color: '#D4F36B', bg: '#FFE58A', label: 'Reading circle' },
  { id: 's2', initials: 'NW', color: '#8FD3FF', bg: '#BDE3FF', label: 'Clean water day' },
  { id: 's3', initials: 'BS', color: '#B9A7FF', bg: '#D9CCFF', label: 'Health camp' },
];

export interface Place {
  id: string;
  name: string;
  kind: string;
  area: string;
  distanceKm: number;
  hours: string;
  openNow: boolean;
  description: string;
  services: string[];
  referrals: number;
  lat: number;
  lng: number;
  free: boolean;
}

export const SAMPLE_PLACES: Place[] = [
  {
    id: 'nirmal-water', name: 'Nirmal Water Trust', kind: 'Clean water point', area: 'Kakati, Belagavi', distanceKm: 2.4,
    hours: '9 am – 5 pm', openNow: true, free: true, referrals: 12, lat: 15.884, lng: 74.512,
    description: 'Tested drinking water and hygiene kits for families. Referred families are served first on Tuesdays and Fridays.',
    services: ['Water testing', 'Hygiene kits', 'Kannada · Hindi'],
  },
  {
    id: 'phc-hindalga', name: 'Hindalga Health Centre', kind: 'Primary health centre', area: 'Hindalga', distanceKm: 3.1,
    hours: '8 am – 2 pm', openNow: true, free: true, referrals: 30, lat: 15.858, lng: 74.47,
    description: 'Government primary health centre: check-ups, vaccinations and maternal care.',
    services: ['Check-ups', 'Vaccination', 'Maternal care'],
  },
  {
    id: 'annapurna-food', name: 'Annapurna Food Bank', kind: 'Food bank', area: 'Udyambag', distanceKm: 4.6,
    hours: '10 am – 6 pm', openNow: false, free: true, referrals: 8, lat: 15.835, lng: 74.53,
    description: 'Weekly ration kits for families referred by partner NGOs.',
    services: ['Ration kits', 'Nutrition advice'],
  },
];

export const MAP_CENTER = { lat: 15.8605, lng: 74.507 };

export interface ActivityItem {
  id: string;
  kind: 'work' | 'community';
  title: string;
  detail: string;
  when: string;
  group: 'Today' | 'This week';
}

export const SAMPLE_ACTIVITY: ActivityItem[] = [
  { id: 'n1', kind: 'work', title: 'New case assigned · DS-0021', detail: 'From Ravi M.', when: '20 min', group: 'Today' },
  { id: 'n2', kind: 'work', title: 'Follow-up overdue · DS-0002', detail: 'Medicine check-in · due yesterday', when: '1 h', group: 'Today' },
  { id: 'n3', kind: 'community', title: 'Sahaya Learning Trust commented', detail: '“Happy to share our volunteer rota.”', when: '1 h', group: 'Today' },
  { id: 'n4', kind: 'community', title: 'Grant match · Rural education fund', detail: 'Closes 15 Dec', when: '2 d', group: 'This week' },
  { id: 'n5', kind: 'community', title: 'Nirmal Water Trust followed your NGO', detail: '', when: '4 d', group: 'This week' },
];
