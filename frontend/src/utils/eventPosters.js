import eethaPoster from '../assets/eetha_poster.jpg';
import avengersDoomsdayPoster from '../assets/avengers_doomsday_poster.jpg';
import dunePoster from '../assets/dune_poster.jpg';
import iceAgePoster from '../assets/ice_age_poster.jpg';
import kingPoster from '../assets/king_poster.jpg';

const POSTER_BY_NAME = {
  eetha: eethaPoster,
  'avengers: doomsday': avengersDoomsdayPoster,
  'dune: part three': dunePoster,
  'ice age: boiling point': iceAgePoster,
  king: kingPoster,
};

export function getEventPoster(eventName) {
  if (!eventName) return null;
  const normalized = String(eventName).trim().toLowerCase();
  return POSTER_BY_NAME[normalized] || null;
}
