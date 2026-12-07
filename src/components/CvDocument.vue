<template>
  <div class="cv-container">
    <!-- Header -->
    <header class="cv-header">
      <h1 class="name">{{ model.cv.basics?.name }}</h1>
      <p v-if="model.cv.basics?.label" class="tagline">{{ model.cv.basics?.label }}</p>
      <p v-if="model.cv.basics?.summary" class="objective">{{ model.cv.basics?.summary }}</p>
      <div class="contact-details">
        <div v-if="model.links.length">
          <template v-for="(item, idx) in model.links" :key="idx"
            ><span v-if="idx > 0" class="sep"> · </span><a v-if="item.href" :href="item.href">{{ item.text }}</a
            ><span v-else>{{ item.text }}</span>
          </template>
        </div>
        <div v-if="model.details.length">
          <template v-for="(item, idx) in model.details" :key="idx"
            ><span v-if="idx > 0" class="sep"> · </span><a v-if="item.href" :href="item.href">{{ item.text }}</a
            ><span v-else>{{ item.text }}</span>
          </template>
        </div>
      </div>
    </header>

    <!-- Experience Section -->
    <section v-if="model.cv.work?.length" class="cv-section">
      <h2 class="section-title">Experience</h2>
      <div v-for="(job, j) in model.cv.work" :key="job.name" class="experience-item">
        <!-- Print keeps the CV's own text (cv.pdf); the screen reads it in the site's dates, the skills on their own line -->
        <div class="item-header">
          <h3 class="company">
            <span class="print-only">{{ job.name }} ({{ job.startDate }} - {{ job.endDate || "Present" }})</span
            ><span class="screen-only head-row"
              >{{ job.name }}<span class="when">{{ nowOr(model.work[j].period) }}</span></span
            >
          </h3>
          <p v-if="job.position" class="role print-only">{{ job.position }}</p>
          <p v-if="model.work[j].role" class="role screen-only">{{ model.work[j].role }}</p>
          <p v-if="model.work[j].skills" class="role skills screen-only">{{ model.work[j].skills }}</p>
        </div>
        <ul v-if="job.highlights?.length" class="bullets">
          <li v-for="(highlight, idx) in job.highlights" :key="idx">{{ highlight }}</li>
        </ul>
      </div>
    </section>

    <!-- Education Section -->
    <section v-if="model.cv.education?.length" class="cv-section">
      <h2 class="section-title">Education</h2>
      <div v-for="(edu, j) in model.cv.education" :key="edu.institution + edu.startDate" class="education-item">
        <div class="item-header">
          <h3 class="institution">
            <span class="print-only">{{ edu.institution }} ({{ edu.startDate }} - {{ edu.endDate }})</span
            ><span class="screen-only head-row"
              >{{ edu.institution }}<span class="when">{{ model.educationPeriods[j] }}</span></span
            >
          </h3>
          <p v-if="edu.studyType" class="degree">{{ edu.studyType }}</p>
        </div>
        <div v-if="edu.courses?.length" class="degree-subtitle">
          {{ buildCoursesLine(edu.courses) }}
        </div>
        <p v-if="edu.score" class="grade">{{ edu.score }}</p>
      </div>
    </section>

    <!-- Projects Section -->
    <section v-if="model.cv.projects?.length" class="cv-section">
      <h2 class="section-title">Personal Projects</h2>
      <div v-for="project in model.cv.projects" :key="project.name" class="project-item">
        <h3 class="project-name">
          <span class="project-title">{{ project.name }}</span>
          <br v-if="project.description" />
          <span class="project-description">{{ project.description }}</span>
        </h3>
        <p v-if="project.keywords?.length" class="skills-list">
          <em>{{ project.keywords.join(" • ") }}</em>
        </p>
      </div>
    </section>

    <!-- Skills Section -->
    <section v-if="model.cv.skills?.length" class="cv-section">
      <h2 class="section-title">Skills</h2>
      <ul class="skills-list">
        <li v-for="skill in model.cv.skills" :key="skill.name" class="skill-row">
          <span class="category-name">{{ skill.name }}:</span>
          {{ skill.keywords?.join(", ") }}
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup lang="ts">
import { useNowOr } from "@/composables/useNowOr";
import type { CvPageModel } from "@/site/models";

/** The CV page's model: the public CV, and its contact lines (contact details only while looking; see cvPageModel) */
defineProps<{ model: CvPageModel }>();

const nowOr = useNowOr();

const buildCoursesLine = (courses: string[]) => {
  if (courses.length === 0) return undefined;
  return `Specialist Modules: ${courses.join(", ")}`;
};
</script>

<style scoped>
/*
 * Two looks. On screen, the CV sits in the site's main column in the site's type and tokens.
 * In print (render:cv prints /cv to public/cv.pdf), it is the classic serif CV, black on white:
 * the @media print block below restates every property the screen styles set on the parts it shows,
 * so the PDF does not depend on them (screen-only parts, and line heights kept in @media screen, never print). Change the print block only on purpose, and re-check cv.pdf against the
 * previous one (page count and text).
 */

/* ─── Screen ─── */
.cv-container {
  color: var(--ink);
}

.cv-header {
  margin-bottom: 40px;
}
.name {
  font-size: 20px;
  font-weight: 600;
}
.tagline,
.objective {
  color: var(--mute);
}
.contact-details {
  margin-top: 8px;
  font: 12.5px/1.6 var(--font-mono);
  color: var(--mute);
}
.contact-details a {
  color: inherit;
}

.cv-section + .cv-section {
  margin-top: 48px;
}
.section-title {
  font-size: 12.5px;
  font-weight: 400;
  color: var(--mute);
  margin-bottom: 20px;
}

.experience-item + .experience-item,
.education-item + .education-item {
  margin-top: 28px;
}
/* The company (or institution) with its dates on the right, as the site's lists set them; stacked on phones */
.company,
.institution {
  font-size: 16px;
  font-weight: 600;
}
.head-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 0 16px;
}
.when {
  color: var(--mute);
  font-weight: 400;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.role,
.degree,
.degree-subtitle,
.grade {
  font-size: 14px;
  color: var(--mute);
}
.role {
  margin-top: 2px;
}
.degree-subtitle,
.grade {
  margin-top: 4px;
}

.bullets {
  margin-top: 10px;
}
.bullets li {
  position: relative;
  padding-left: 16px;
  font-size: 15px;
}
.bullets li + li {
  margin-top: 6px;
}
.bullets li::before {
  content: "–";
  position: absolute;
  left: 0;
  color: var(--mute);
}

.project-item + .project-item {
  margin-top: 14px;
}
.project-name {
  font-size: inherit;
  font-weight: 400;
}
.project-title {
  font-weight: 500;
}
.project-description {
  color: var(--mute);
}
.skills-list {
  color: var(--mute);
}
.project-item .skills-list {
  font-size: 13px;
}
.skill-row + .skill-row {
  margin-top: 6px;
}
.category-name {
  color: var(--ink);
  font-weight: 500;
}

/* Each screen-only part has a print-only twin holding the CV's own text: print shows only that.
   Line heights the print block doesn't restate stay screen-only, so they can't reach cv.pdf. */
@media screen {
  .print-only {
    display: none;
  }
  .name {
    line-height: 1.3;
  }
  .bullets li {
    line-height: 1.6;
  }
}

/* ─── Print: the CV as cv.pdf has always looked ─── */
@media print {
  .cv-container {
    max-width: 210mm;
    margin: 0 auto;
    padding: 0;
    background: white;
    color: #000;
    font-family: "Georgia", "Times New Roman", serif;
    font-size: 9pt;
    line-height: 1.15;
  }
  .cv-container a {
    color: inherit;
    text-decoration: none;
  }

  .cv-header {
    text-align: center;
    margin-bottom: 5pt;
    padding-bottom: 0;
  }
  .name {
    font-size: 18pt;
    font-weight: normal;
    margin: 0 0 2pt;
    color: #000;
  }
  .tagline {
    font-size: 9pt;
    color: #000;
    font-weight: 500;
    margin: 0 0 2pt;
  }
  .objective {
    font-size: 10pt;
    font-style: italic;
    margin: 0 0 2pt;
    color: #333;
  }
  .contact-details {
    margin-top: 0;
    font-family: "Courier New", Courier, monospace;
    font-size: 9pt;
    line-height: inherit;
    color: inherit;
  }

  .cv-section,
  .cv-section + .cv-section {
    margin-top: 0;
    margin-bottom: 5pt;
  }
  .section-title {
    font-size: 11pt;
    font-weight: bold;
    color: #000;
    margin: 0 0 3pt;
    border-bottom: 1px solid #000;
    padding-bottom: 3px;
  }

  .experience-item,
  .experience-item + .experience-item,
  .education-item,
  .education-item + .education-item {
    margin-top: 0;
    margin-bottom: 4pt;
  }
  .item-header {
    margin-bottom: 1pt;
  }
  .company,
  .institution {
    font-size: 10pt;
    font-weight: bold;
    margin: 0;
    color: #000;
  }
  .role,
  .degree {
    font-size: 10pt;
    font-style: italic;
    margin: 2px 0 0;
    color: #333;
  }
  .degree-subtitle {
    margin-top: 0;
    font-size: 9pt;
    color: #333;
  }

  .bullets {
    margin: 2pt 0 0 14pt;
    padding: 0;
    list-style-type: disc;
  }
  .bullets li,
  .bullets li + li {
    position: static;
    padding-left: 0;
    margin-top: 0;
    margin-bottom: 1pt;
    font-size: 10pt;
  }
  .bullets li::before {
    content: none;
  }

  .grade {
    font-size: 10pt;
    font-style: italic;
    margin: 4px 0 0 20pt;
    color: #333;
  }

  .project-item,
  .project-item + .project-item {
    margin-top: 0;
    margin-bottom: 2pt;
  }
  .project-name {
    font-size: 10pt;
    font-weight: normal;
    margin: 0;
    display: block;
  }
  .project-title {
    font-weight: bold;
  }
  .project-description {
    font-weight: normal;
    color: inherit;
  }

  .skills-list,
  .project-item .skills-list {
    font-size: 9pt;
    color: #555;
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .skill-row,
  .skill-row + .skill-row {
    font-size: 8.5pt;
    margin-top: 0;
    margin-bottom: 1pt;
    color: #333;
  }
  .category-name {
    font-weight: bold;
    color: #000;
  }
  .screen-only {
    display: none;
  }
}
</style>
