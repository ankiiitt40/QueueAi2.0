/**
 * 🌍 GLOBAL NEURAL ATLAS
 * Research-backed peak posting times for different regions.
 */
export const worldTimezones = [
  { country: 'India', zone: 'Asia/Kolkata', label: 'IST (UTC+5:30)', peakTimes: ['08:30', '12:00', '18:30', '21:00'] },
  { country: 'USA (East)', zone: 'America/New_York', label: 'EST (UTC-5)', peakTimes: ['09:00', '13:00', '17:00', '20:00'] },
  { country: 'USA (West)', zone: 'America/Los_Angeles', label: 'PST (UTC-8)', peakTimes: ['08:00', '12:00', '16:00', '19:00'] },
  { country: 'UK', zone: 'Europe/London', label: 'GMT (UTC+0)', peakTimes: ['08:00', '12:30', '18:00', '21:00'] },
  { country: 'Germany', zone: 'Europe/Berlin', label: 'CET (UTC+1)', peakTimes: ['08:00', '13:00', '18:00', '20:30'] },
  { country: 'Japan', zone: 'Asia/Tokyo', label: 'JST (UTC+9)', peakTimes: ['07:00', '12:00', '19:00', '22:00'] },
  { country: 'Australia (Sydney)', zone: 'Australia/Sydney', label: 'AEDT (UTC+11)', peakTimes: ['08:00', '13:00', '18:00', '21:00'] },
  { country: 'Dubai', zone: 'Asia/Dubai', label: 'GST (UTC+4)', peakTimes: ['09:00', '13:00', '18:00', '21:30'] },
  { country: 'Brazil', zone: 'America/Sao_Paulo', label: 'BRT (UTC-3)', peakTimes: ['09:00', '12:30', '18:00', '20:00'] },
  { country: 'Singapore', zone: 'Asia/Singapore', label: 'SGT (UTC+8)', peakTimes: ['08:30', '12:30', '18:30', '21:00'] },
  { country: 'Canada (Toronto)', zone: 'America/Toronto', label: 'EST (UTC-5)', peakTimes: ['09:00', '13:00', '17:30', '20:30'] },
  { country: 'France', zone: 'Europe/Paris', label: 'CET (UTC+1)', peakTimes: ['08:30', '12:30', '18:30', '21:00'] }
];

export const getRecommendedTimes = (countryName) => {
  const data = worldTimezones.find(t => t.country === countryName);
  return data ? data.peakTimes : ['09:00', '13:00', '18:00', '21:00'];
};
