// src/data/homeCurriculum.ts
/**
 * Featured Home Lesson Cards Facade
 * Hydrated dynamically from static/manifests/site-config.json (`home.featuredLessons`).
 */

import {
  getSiteConfig,
  subscribeSiteConfig,
  type SiteHomeLessonCard,
} from '../services/siteConfigStore';

export type LessonCard = SiteHomeLessonCard;

export const FEATURED_LESSONS: LessonCard[] = [];

function syncFeaturedLessons(): void {
  const lessons = getSiteConfig().home.featuredLessons || [];
  FEATURED_LESSONS.splice(0, FEATURED_LESSONS.length, ...lessons);
}

syncFeaturedLessons();
subscribeSiteConfig(syncFeaturedLessons);
