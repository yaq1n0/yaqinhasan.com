---
title: "Hiring in the Age of GenAI"
date: "2026-03-30"
description: "Observations on hiring in the age of GenAI and predictions on the future of hiring."
tags: ["opinion", "ai", "hiring"]
draft: false
---

I wanted to write about my observations on the state of hiring and job hunting in 2026, like everyone else.
But I want to be more radical, and present a novel prediction on what might actually fix the system.

Hiring is majorly broken, the systems set up were never meant to handle 1000s of candidates per role and candidates are spending more time than ever sending their applications into the [void](https://voidapply.com).

It has become a hellscape, an arms race between candidates and companies, both using AI.

I want to present my thesis my walking through the past, the present and the future.

## BC (Before ChatGPT): Traditional Hiring

Traditional hiring was far from perfect, but it relied on one thing: _humans talking to humans_.

It was simple, write and submit a CV explaining what you can do, a recruiter skims it and decides if you're worth a callback and an interview (maybe 2), then you get a decision.

Most people applied to a few roles they were genuinely interested in and invested an amount of time into each of their applications. Most roles got applicants who have read the description, considered if it was a good fit and were generally self-selected and interested.

Slowly, automation increased, the job market worsened, and a couple dozen selected applications became a hundred or so.
But this was a manageable increase, people were still applying in large the same patterns, just more aggressively, with more spray n pray.

## 2-4 AC (After ChatGPT): Towards The 2026 Hiring Hellscape

"Until the fire nation attacked"/"Until OpenAI dropped ChatGPT"

- Searching for roles became a game of using AI agents to scour the web for thousands of listings
- Tailoring your CV? Just get Claude to rewrite it
- Write a cover letter? Perfect cover letters for the job description, every time
- Applying? Just hook up OpenClaw and have it apply for jobs in your sleep

Companies responded

- ATS filtering dumps most applications before someone even sees it
- Try to keyword-match? They'll use AI to parse your application
- Applied over a week after the application? It's not even seen

Candidates apply more, Companies filter harder, and it's an infinite loop. A never-ending arms race of who can use the superior automation to win against the other side's automation.

Here's the question nobody seems to be asking: if AI can ace your interview, _why are you testing things AI can do?_

The least valuable work a software engineer does is the work that's easily automated. Our value lies in understanding ambiguous requirements, making architectural trade-offs, communicating with stakeholders, debugging systems that don't have clean error messages, and making judgment calls about what to build and what not to build. None of this shows up in a LeetCode problem. None of it shows up in a keyword-optimised CV. None of it shows up in a take-home that's been vibe-coded with Cursor.

The entire hiring pipeline — from application to offer — is optimising for signals that AI has rendered meaningless. And both sides know it.

## 5+ AC: Where We Need to Go

I think hiring will swing back toward humans. Not because of nostalgia, but because the AI-mediated approach is failing on its own terms. When neither candidates nor companies are getting what they want, the system has to change.

Here's what I think that looks like:

### Kill the Arms Race: Make Applications Expensive Again

The core problem is that applying is too cheap. When it costs nothing to submit an application, candidates submit hundreds. When companies receive hundreds of applications, they automate filtering. When filtering is automated, candidates optimise for the automation. The doom loop.

The fix isn't charging candidates money. It's requiring _effort that can't be automated_. Short, role-specific prompts that require genuine thought. Video introductions. Anything that introduces enough friction to separate high-intent applicants from spray-and-pray bots, without creating an unreasonable burden.

Some companies are already experimenting with this. The goal isn't to make applying painful — it's to make applying _meaningful_ again.

### Assess What Actually Matters

If AI can write code, test code, and optimise code, then "can this person write code?" is the wrong question. The right questions are:

- **Can they evaluate AI-generated code?** Give them a codebase with AI-generated bugs and see if they can find them. This is closer to what the actual job looks like in 2026 anyway.
- **Can they make architectural decisions?** System design interviews are more valuable than they've ever been, because this is the layer AI is worst at. Understanding trade-offs, constraints, and business context requires the kind of judgment that doesn't compress into a prompt.
- **Can they communicate?** Pair programming sessions — real ones, not performative whiteboarding — reveal how someone thinks, collaborates, and explains their reasoning. This is nearly impossible to fake, even with AI assistance.
- **Can they learn?** Give them a technology they haven't used before and see how they approach it. The half-life of any specific technical skill is shrinking rapidly. Adaptability is the meta-skill.

Gartner predicts that 50% of organisations will require "AI-free" skills assessments by 2026. I think this is directionally right but misses the point. The goal shouldn't be to ban AI from interviews — it should be to test the skills that AI _can't_ replicate.

### Bring Humans Back Into the Loop

The most reliable hiring signal has always been: "can this person work with us?" The only way to answer that is for humans to interact with humans.

I think we'll see a shift toward shorter, more frequent human touchpoints earlier in the process. Instead of automated screens followed by a gauntlet of formal interviews, companies will invest in brief, informal conversations — 15-minute video calls with actual team members, not chatbots. The purpose isn't to test technical knowledge. It's to answer the basic question: "is this a real person who actually wants this job and can hold a coherent conversation about their work?"

This doesn't scale the way AI screening does. That's the point. If you're receiving so many applications that you can't have a brief human conversation with viable candidates, your top-of-funnel is broken and no amount of AI filtering will fix it.

### Portfolio Over Pedigree

When CVs are AI-generated and credentials are easy to fabricate, the only reliable signal is _demonstrable work_. Open-source contributions. Side projects with real commits. Blog posts that show how someone thinks. A GitHub profile that tells a story about what someone has built and how they build it.

This isn't a new idea, but AI has made it urgent. When the traditional signals collapse, proof-of-work is what remains. Companies that learn to evaluate portfolios — not just for polish, but for evidence of genuine engineering judgment — will hire better than companies that keep feeding CVs into the AI wood chipper.

### Paid Trial Periods

The ultimate signal is: can this person do the job? The most direct way to answer that is to let them do the job.

Short, paid trial periods or contract-to-hire arrangements let both sides evaluate fit with real data instead of interview theatre. The candidate gets to see whether the company, the team, and the codebase are what they were promised. The company gets to see whether the candidate can actually deliver.

This won't work for every role or every candidate, and it requires companies to actually invest in onboarding instead of treating the interview as a substitute for it. But it's a better signal than anything a 45-minute coding puzzle can provide.

## The Thesis

AI didn't break hiring by being evil. It broke hiring by making the existing signals worthless. CVs, cover letters, coding puzzles, keyword matching — all of these were already imperfect proxies for "can this person do the job?" AI just exposed how thin they always were.

The companies that will win the talent war in 2028 and beyond are the ones that stop trying to out-automate the automation. They'll invest in human judgment, assess skills that can't be gamed by AI, and design processes where both sides — candidate and company — are treated as people, not as inputs to a filtering algorithm.

The arms race is a losing game. The only winning move is to stop playing.
