# Changelog

All notable changes to Manifold will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.35.7](https://github.com/dhanesh/manifold/compare/v2.35.6...v2.35.7) (2026-12-30)

### Bug Fixes

* **hooks:** emit context in the shape claude code reads ([56eb44c](https://github.com/dhanesh/manifold/commit/56eb44c1ba77cd5727d462c23eab88baac283dbe))
* **install:** ship the shared references with script installs ([de31e17](https://github.com/dhanesh/manifold/commit/de31e177324f3a1ba73fcf1e26437cda0bf364b1))

### Performance

* **m4-generate:** fold per-task subagents into one agent loop ([bf5be09](https://github.com/dhanesh/manifold/commit/bf5be09f73e4be1726246b8af22a9c520215dba1))

## [2.35.6](https://github.com/dhanesh/manifold/compare/v2.35.5...v2.35.6) (2026-12-30)

### Bug Fixes

* **install:** ship the shared references with script installs ([47011ce](https://github.com/dhanesh/manifold/commit/47011ce2cdd3a0344826d16f581a079f2724f06e))
* **plugin:** make reference links in plugin commands openable ([3aae692](https://github.com/dhanesh/manifold/commit/3aae692abf232c0d326873c7ee6434324d15fb6a))

## [2.35.5](https://github.com/dhanesh/manifold/compare/v2.35.4...v2.35.5) (2026-10-10)

### Bug Fixes

* **m4-generate:** restore the 400-line phase-file ceiling ([63ba323](https://github.com/dhanesh/manifold/commit/63ba323f3f4252bd4d1e9c92103694b9ab00be42))

## [2.35.4](https://github.com/dhanesh/manifold/compare/v2.35.3...v2.35.4) (2026-10-10)

### Bug Fixes

* **install:** templates never install on linux — tar glob is rejected ([33660bf](https://github.com/dhanesh/manifold/commit/33660bf1eed3088fec4891a687940ebacba497b7))

## [2.35.3](https://github.com/dhanesh/manifold/compare/v2.35.2...v2.35.3) (2026-09-11)

### Bug Fixes

* **ci:** assert the published one-liner installs the latest release ([c1e2e73](https://github.com/dhanesh/manifold/commit/c1e2e73db8196b58ae3d8b5c4dc408b0441f167d))
* **ci:** capture line coverage, not function coverage ([d1628fc](https://github.com/dhanesh/manifold/commit/d1628fcabdb6c890a42adf9d258b6976a650adb9)), closes [#23](https://github.com/dhanesh/manifold/issues/23)
* **release:** pin semantic-release plugins to unbreak generateNotes ([fd5dba5](https://github.com/dhanesh/manifold/commit/fd5dba52bbfa12ff8a3977d2ef1061d5dc4092fe))

## [2.35.2](https://github.com/dhanesh/manifold/compare/v2.35.1...v2.35.2) (2026-09-11)

### Bug Fixes

* **ci:** manifold-verify selected 1 of 22 manifolds and reported green ([fb5c9ef](https://github.com/dhanesh/manifold/commit/fb5c9ef0faabe61b9caf6a5ee8a3fb42b215ade6))
* **ci:** pin @types/bun and freeze lockfile installs ([a461431](https://github.com/dhanesh/manifold/commit/a461431ea72485ec5744141a4d361b5d39a377d6)), closes [#40003](https://github.com/dhanesh/manifold/issues/40003)
* **ci:** pin bun in the diff guard so generated artifacts reproduce ([6430c80](https://github.com/dhanesh/manifold/commit/6430c80d6b392285662c553476064869326e046c))
* **ci:** point the bundle-drift hint at the real build command ([b8ace35](https://github.com/dhanesh/manifold/commit/b8ace358daa3d23263d3d28aef755de971d4d640))
* **cli:** tensions are "documented", not "detected" ([0acfaad](https://github.com/dhanesh/manifold/commit/0acfaad0bc83fc4cd6e83f874c5f65dd2b6ae69f))
* **install:** make the documented quickstart actually work from cold ([22a27a6](https://github.com/dhanesh/manifold/commit/22a27a600dd83b092b5878c9fb39660560cb6556))
* **plugin:** re-sync the context hook after the tension wording change ([1e4b67b](https://github.com/dhanesh/manifold/commit/1e4b67b55f0e333651fe7dbf266f7f03637806ab))
* **serve:** unbreak typecheck on bun-types signal overloads ([894b172](https://github.com/dhanesh/manifold/commit/894b1722d142d718ad749c5f900e40bf5b79e966)), closes [oven-sh/bun#40003](https://github.com/oven-sh/bun/issues/40003) [#30](https://github.com/dhanesh/manifold/issues/30)
* **solver:** detect unitless numeric limits in resource conflicts ([c98b703](https://github.com/dhanesh/manifold/commit/c98b7035d9cf33dfb3374ea317ec1efe2c58e710))
* **validate:** populate manifold on json-md so --conflicts runs ([f2ee6bf](https://github.com/dhanesh/manifold/commit/f2ee6bf4bfc27fc78743c483d554140a19df23f1))

## [2.35.2](https://github.com/dhanesh/manifold/compare/v2.35.1...v2.35.2) (2026-09-11)

### Bug Fixes

* **ci:** manifold-verify selected 1 of 22 manifolds and reported green ([fb5c9ef](https://github.com/dhanesh/manifold/commit/fb5c9ef0faabe61b9caf6a5ee8a3fb42b215ade6))
* **ci:** pin @types/bun and freeze lockfile installs ([a461431](https://github.com/dhanesh/manifold/commit/a461431ea72485ec5744141a4d361b5d39a377d6)), closes [#40003](https://github.com/dhanesh/manifold/issues/40003)
* **ci:** pin bun in the diff guard so generated artifacts reproduce ([6430c80](https://github.com/dhanesh/manifold/commit/6430c80d6b392285662c553476064869326e046c))
* **ci:** point the bundle-drift hint at the real build command ([b8ace35](https://github.com/dhanesh/manifold/commit/b8ace358daa3d23263d3d28aef755de971d4d640))
* **cli:** tensions are "documented", not "detected" ([0acfaad](https://github.com/dhanesh/manifold/commit/0acfaad0bc83fc4cd6e83f874c5f65dd2b6ae69f))
* **install:** make the documented quickstart actually work from cold ([22a27a6](https://github.com/dhanesh/manifold/commit/22a27a600dd83b092b5878c9fb39660560cb6556))
* **plugin:** re-sync the context hook after the tension wording change ([1e4b67b](https://github.com/dhanesh/manifold/commit/1e4b67b55f0e333651fe7dbf266f7f03637806ab))
* **serve:** unbreak typecheck on bun-types signal overloads ([894b172](https://github.com/dhanesh/manifold/commit/894b1722d142d718ad749c5f900e40bf5b79e966)), closes [oven-sh/bun#40003](https://github.com/oven-sh/bun/issues/40003) [#30](https://github.com/dhanesh/manifold/issues/30)
* **solver:** detect unitless numeric limits in resource conflicts ([c98b703](https://github.com/dhanesh/manifold/commit/c98b7035d9cf33dfb3374ea317ec1efe2c58e710))
* **validate:** populate manifold on json-md so --conflicts runs ([f2ee6bf](https://github.com/dhanesh/manifold/commit/f2ee6bf4bfc27fc78743c483d554140a19df23f1))

## [2.35.1](https://github.com/dhanesh/manifold/compare/v2.35.0...v2.35.1) (2026-07-04)

## [2.35.0](https://github.com/dhanesh/manifold/compare/v2.34.0...v2.35.0) (2026-06-20)

### Features

* **solver:** detect constraint dependency cycles in validate and doctor ([#13](https://github.com/dhanesh/manifold/issues/13)) ([0b7f462](https://github.com/dhanesh/manifold/commit/0b7f4627dd1000c4d5c7ae37df99a85330d88b56))

## [2.34.0](https://github.com/dhanesh/manifold/compare/v2.33.0...v2.34.0) (2026-06-15)

### Features

* **m3-anchor:** add backward-reasoning edge map with relevance/confidence ([2715bd1](https://github.com/dhanesh/manifold/commit/2715bd190c6cb2548a699940365c9ca372a10a4a))
* **serve:** make the backward-reasoning sankey edge-map aware ([e0e4a2f](https://github.com/dhanesh/manifold/commit/e0e4a2f9af5765dd7c3b7cb39907adaecb3b3911))

## [2.33.0](https://github.com/dhanesh/manifold/compare/v2.32.1...v2.33.0) (2026-05-17)

### Features

* **cli:** add manifold doctor command with exit codes and json rendering ([7e16a1a](https://github.com/dhanesh/manifold/commit/7e16a1a31b21648844cfd352b3c3c2b24cd78e20))
* **doctor:** implement doctor library with four repo-health checks ([3f7ec3f](https://github.com/dhanesh/manifold/commit/3f7ec3f03be9b7c70ea695f3efa96ea5f1714896))
* **m4-generate:** become a subagent coordinator with in-loop review ([c831320](https://github.com/dhanesh/manifold/commit/c831320a6dc1d3b43e2f60752e274674c1b9bb54))
* **m5-verify:** add satisfied evidence floor and verification discipline ([ff51fc6](https://github.com/dhanesh/manifold/commit/ff51fc6dbe5d5dc632f2d79b18b979b74b1cea8d))

### Bug Fixes

* **doctor:** correct fingerprint guard, move fingerprint lib into cli, tidy helpers ([a4cf260](https://github.com/dhanesh/manifold/commit/a4cf26056b473f48e0bdcc782acf00e0bacac770))
* **doctor:** detect bad .md files, guard statsync calls, hash-based plugin compare ([41d200b](https://github.com/dhanesh/manifold/commit/41d200b64a41987541b1a2fb6803a8c040be6130))
* **doctor:** eliminate filesystem i/o from invalid-manifold check ([601b7f8](https://github.com/dhanesh/manifold/commit/601b7f88f36b1474b6385c4bcb827e352b6e446e))
* **doctor:** reuse shared fingerprint helper instead of reimplementing hash ([fca3760](https://github.com/dhanesh/manifold/commit/fca376071c65f1e5763052cc1ea405b2d57bcad2))
* **m4-generate:** resolve coordinator-model review findings ([4ddc83d](https://github.com/dhanesh/manifold/commit/4ddc83d1cf594698d911aabc7ceeadcdc780480a))
* **m5-verify:** clarify manual_review evidence status wording ([376d8a6](https://github.com/dhanesh/manifold/commit/376d8a6caf123b27d3fb21b9f3f64a89d7ac0378))
* **m5-verify:** clarify satisfied floor axes and cover manual_review ([7ca9558](https://github.com/dhanesh/manifold/commit/7ca9558076afc1713bc99b0e32987063b1785ad1))
* **sync:** recurse into commands/references when syncing to plugin ([869dd37](https://github.com/dhanesh/manifold/commit/869dd37478a02ab29bb4320e364e9b21223c6699))
* **verify:** require full-constraint-scope checks in m5 and reviewer prompts ([5abba22](https://github.com/dhanesh/manifold/commit/5abba22702d9247b67d9f5bd3e430b34b005025a))

## [2.32.1](https://github.com/dhanesh/manifold/compare/v2.32.0...v2.32.1) (2026-05-03)

### Bug Fixes

* **m1-constrain:** release the elicitation-pattern adoption from f4b8afc ([6fa5bd7](https://github.com/dhanesh/manifold/commit/6fa5bd78967eb71254a235280604e7b7cc06dcfb))

## [2.32.0](https://github.com/dhanesh/manifold/compare/v2.31.3...v2.32.0) (2026-05-01)

### Features

* **serve:** add manifold-serve pwa visualiser with apple-themed story spine ([861fadf](https://github.com/dhanesh/manifold/commit/861fadf237567e3296840b36488b171245d643e5))

## [2.31.3](https://github.com/dhanesh/manifold/compare/v2.31.2...v2.31.3) (2026-04-18)

### Bug Fixes

* **release:** pin bun to 1.3.11 and revert to linux cross-compile ([6ec78ed](https://github.com/dhanesh/manifold/commit/6ec78edbbfa59bf30ebaa512a6afe4f76644615a))

## [2.31.2](https://github.com/dhanesh/manifold/compare/v2.31.1...v2.31.2) (2026-04-18)

### Bug Fixes

* **release:** skip codesign when bun already signed the mach-o ([a4808f2](https://github.com/dhanesh/manifold/commit/a4808f2685e49bb06cff3f7416334c50b2e9d6d8))

## [2.31.1](https://github.com/dhanesh/manifold/compare/v2.31.0...v2.31.1) (2026-04-18)

### Bug Fixes

* **release:** sign darwin binaries on macos runners ([acf98b2](https://github.com/dhanesh/manifold/commit/acf98b291c63e74187143d99c532f81122ea4655))

## [2.31.0](https://github.com/dhanesh/manifold/compare/v2.30.2...v2.31.0) (2026-04-18)

### Features

* add phase-commons hook and reduce context rot across all phases ([ea96ec5](https://github.com/dhanesh/manifold/commit/ea96ec561330b4f9a5825580aabb50ee6752b3fe))
* **schema:** non-software domain branch + prompt-eval polish (closes prompt-eval-fixes-v2) ([f36ecd6](https://github.com/dhanesh/manifold/commit/f36ecd6188233b806a876ce70b9c2d7c9bbb7fb7))

### Bug Fixes

* auto-update cli binary when hooks.json references unsupported commands ([9bb0108](https://github.com/dhanesh/manifold/commit/9bb0108b3604221da8384ae3a4a09cc06f2819b1))
* make hooks.json canonical in install/ and sync to plugin/ ([0fccd91](https://github.com/dhanesh/manifold/commit/0fccd9143bbeb430c0cecc3a3fb8ab560fcda44f))
* pin cli version to plugin manifest and dual-write manifest ([31a9d3a](https://github.com/dhanesh/manifold/commit/31a9d3aece683c0bea9ac3693c3557cfdb9fd9a3))

## [2.30.2](https://github.com/dhanesh/manifold/compare/v2.30.1...v2.30.2) (2026-04-08)

### Bug Fixes

* implement prompt eval fixes — 12 issues resolved across 8 phase commands ([2034e88](https://github.com/dhanesh/manifold/commit/2034e88619af32a937db9a959fc4cc82325f84d2))

## [2.30.1](https://github.com/dhanesh/manifold/compare/v2.30.0...v2.30.1) (2026-04-05)

### Bug Fixes

* revert zod 4 upgrade that breaks schema validation ([2545031](https://github.com/dhanesh/manifold/commit/2545031feae5d064d4b326d770529939620b74c9)), closes [#5](https://github.com/dhanesh/manifold/issues/5)

## [2.30.0](https://github.com/dhanesh/manifold/compare/v2.29.0...v2.30.0) (2026-04-05)

### Features

* enhance thinking prompts with cross-phase data flow and quality gates ([890159a](https://github.com/dhanesh/manifold/commit/890159a56b938bc2dec6beb012640e77e0bcb90b))

## [2.29.0](https://github.com/dhanesh/manifold/compare/v2.28.4...v2.29.0) (2026-04-05)

### Features

* cross-platform hooks, structured logging, file splitting, windows support ([fd90b6a](https://github.com/dhanesh/manifold/commit/fd90b6a783e7a80db70bb709dd7bfe873bdfde3e))

## [2.28.4](https://github.com/dhanesh/manifold/compare/v2.28.3...v2.28.4) (2026-04-03)

### Bug Fixes

* convert yaml schema examples to json and fix 7 validation failures ([187ccce](https://github.com/dhanesh/manifold/commit/187ccce9fc2145071a7468ad1ff5830d33453f78))

## [2.28.3](https://github.com/dhanesh/manifold/compare/v2.28.2...v2.28.3) (2026-04-03)

### Bug Fixes

* enforce required schema fields in skill examples and add post-write validation hook ([b15bf75](https://github.com/dhanesh/manifold/commit/b15bf75f507108ccdb7b19cfbe34780c00b3161d))

## [2.28.2](https://github.com/dhanesh/manifold/compare/v2.28.1...v2.28.2) (2026-03-30)

### Bug Fixes

* add scope guards to prevent phases from exceeding their mandate ([f0daa7d](https://github.com/dhanesh/manifold/commit/f0daa7d23e36bfb3be275b9873237fef752567c9))

## [2.28.1](https://github.com/dhanesh/manifold/compare/v2.28.0...v2.28.1) (2026-03-30)

### Bug Fixes

* resolve recursive json schema reference warning in cli ([9bda0ec](https://github.com/dhanesh/manifold/commit/9bda0ec123e625e2893fcefd5018dfd4de92b737))

## [2.28.0](https://github.com/dhanesh/manifold/compare/v2.27.1...v2.28.0) (2026-03-27)

### Features

* add 8 constraint enhancements + non-software domain support ([61b7a55](https://github.com/dhanesh/manifold/commit/61b7a55558e66f3282c5fcf4292781bbb2717a50))

## [2.27.1](https://github.com/dhanesh/manifold/compare/v2.27.0...v2.27.1) (2026-03-27)

### Bug Fixes

* align parser interfaces with structure-schema types ([c91376f](https://github.com/dhanesh/manifold/commit/c91376f151275bef29984be85f45f79b5eab97ae))
* correct operator precedence in markdown section header check ([38ba6a5](https://github.com/dhanesh/manifold/commit/38ba6a5405bb5cd390c6272e2fcc405e49896307))
* make evidence counting categories mutually exclusive ([60a9152](https://github.com/dhanesh/manifold/commit/60a915230e0d5a816c029540c670cd24aebbd31a))
* replace non-null assertions with safe optional chaining ([39d9c28](https://github.com/dhanesh/manifold/commit/39d9c287b1e0bb2bf3c039369952621d5f2dca93))
* resolve all remaining type errors in test files ([b81deaf](https://github.com/dhanesh/manifold/commit/b81deafd705371498db0aee89a504fd4eb5c579e))
* resolve migrate.ts type errors and correct artifact_class union ([5a21cb0](https://github.com/dhanesh/manifold/commit/5a21cb0073bde613480e5a9f55e856c36e9b4542))
* resolve process variable shadowing in parallel-executor ([8a2afde](https://github.com/dhanesh/manifold/commit/8a2afdebf1a2590fda68d98d04713b4e5bab77b9))

### Refactoring

* consolidate validation constants to single source of truth ([d3ef535](https://github.com/dhanesh/manifold/commit/d3ef535aee932394da6be943688cc7c5fccf01f0))
* eliminate redundant directory lookup in verify command ([e0b915b](https://github.com/dhanesh/manifold/commit/e0b915b6bb99ae1389a6b6e0fced3caf5219fee4))
* remove dead code and replace require() with static imports ([d1c49ed](https://github.com/dhanesh/manifold/commit/d1c49ed4d2b1427d0ade884c5d5f90c2b40c3e92))
* use structured warning output in solver module ([47e5413](https://github.com/dhanesh/manifold/commit/47e5413caa9f8915939a76f2b6ecb9b29038e80f))

## [2.27.0](https://github.com/dhanesh/manifold/compare/v2.26.0...v2.27.0) (2026-03-14)

### Features

* add mandatory context lookup via WebSearch to m1, m2, m3 phases ([68f544b](https://github.com/dhanesh/manifold/commit/68f544b5db00398439fe363b8d8e1daa88778d82))

## [2.26.0](https://github.com/dhanesh/manifold/compare/v2.25.0...v2.26.0) (2026-03-13)

### Features

* add evidence engine, drift detection, and evidence integrity validation ([c4d30ff](https://github.com/dhanesh/manifold/commit/c4d30ff70cdace9f0be12308baee826c4c78883b))

## [2.25.0](https://github.com/dhanesh/manifold/compare/v2.24.0...v2.25.0) (2026-03-06)

### Features

* enforce structured input and next-step suggestions across all agents ([bdde201](https://github.com/dhanesh/manifold/commit/bdde201f69da53994ca6f3760e97f935f9d7125e))

## [2.24.0](https://github.com/dhanesh/manifold/compare/v2.23.4...v2.24.0) (2026-02-13)

### Features

* add --template flag to cli init, fix uninstall/verify/test issues ([348b4bf](https://github.com/dhanesh/manifold/commit/348b4bf5e296ae84fdbef3ee85c53ddf592b985c))

## [2.23.4](https://github.com/dhanesh/manifold/compare/v2.23.3...v2.23.4) (2026-02-12)

### Refactoring

* standardize all command references to plugin namespace format ([bac075c](https://github.com/dhanesh/manifold/commit/bac075c9bbc6bfd2182ecc3246e6a2b6739f446b))

## [2.23.3](https://github.com/dhanesh/manifold/compare/v2.23.2...v2.23.3) (2026-02-12)

### Bug Fixes

* redirect uninstall status messages to stderr ([9c30e16](https://github.com/dhanesh/manifold/commit/9c30e16d6212da5653cca9566d963c467df9a5df))

## [2.23.2](https://github.com/dhanesh/manifold/compare/v2.23.1...v2.23.2) (2026-02-12)

### Bug Fixes

* **ci:** add bun to release workflow and rebuild agent artifacts ([4ee18b8](https://github.com/dhanesh/manifold/commit/4ee18b83d630c8ccd1435583439d0c71b4ca392e))
* **ci:** remove bun install from release workflow ([2364e59](https://github.com/dhanesh/manifold/commit/2364e59ce056577ef39eb8ffcde88acbcb291b09))
* replace plugin symlinks with real files for marketplace installs ([dd3d437](https://github.com/dhanesh/manifold/commit/dd3d437293373d19f999a8236133c08c67ee13ac))

## [2.23.1](https://github.com/dhanesh/manifold/compare/v2.23.0...v2.23.1) (2026-02-11)

### Refactoring

* consolidate plugin/install duplication via symlinks ([9fb34f8](https://github.com/dhanesh/manifold/commit/9fb34f88b1224f98a554123a8af688e447418857))

## [2.23.0](https://github.com/dhanesh/manifold/compare/v2.22.0...v2.23.0) (2026-02-10)

### Features

* add claude code plugin distribution ([d1ea8a1](https://github.com/dhanesh/manifold/commit/d1ea8a115e3789ff593d01ce88d0cb9268cc3342))

## [2.22.0](https://github.com/dhanesh/manifold/compare/v2.21.0...v2.22.0) (2026-02-07)

### Features

* add 10 pm templates for greenfield projects and general pm workflows ([b2216cc](https://github.com/dhanesh/manifold/commit/b2216ccd641203d3333a4398825adf135d85c2b9))

## [2.21.0](https://github.com/dhanesh/manifold/compare/v2.20.0...v2.21.0) (2026-02-07)

### Features

* terminal-optimized graph rendering with z-order patch ([9d4aecb](https://github.com/dhanesh/manifold/commit/9d4aecb5ddb605425746f9b0ee79b62d80dcc125))

## [2.20.0](https://github.com/dhanesh/manifold/compare/v2.19.3...v2.20.0) (2026-02-07)

### Features

* replace ascii renderer with beautiful-mermaid across all viz commands ([8466f74](https://github.com/dhanesh/manifold/commit/8466f745126894233530f16adef4c17895f3a3b8))

## [2.19.3](https://github.com/dhanesh/manifold/compare/v2.19.2...v2.19.3) (2026-02-06)

### Bug Fixes

* quote yaml descriptions in codex skill.md to handle colons ([1248b86](https://github.com/dhanesh/manifold/commit/1248b8686ba9f0031e65601842261f5a86ce2630))

## [2.19.2](https://github.com/dhanesh/manifold/compare/v2.19.1...v2.19.2) (2026-02-06)

### Bug Fixes

* add yaml frontmatter delimiters to codex skill.md files ([3f03cdd](https://github.com/dhanesh/manifold/commit/3f03cdd0ccea6cadc6fe141d4a511f1632b0a915))

## [2.19.1](https://github.com/dhanesh/manifold/compare/v2.19.0...v2.19.1) (2026-02-06)

### Bug Fixes

* unescape yaml frontmatter quotes in build-commands parser ([01893e5](https://github.com/dhanesh/manifold/commit/01893e59d08846d50ba1c729825fbaac3cc78b7c))

## [2.19.0](https://github.com/dhanesh/manifold/compare/v2.18.0...v2.19.0) (2026-02-06)

### Features

* add multi-agent support for gemini and codex ([eebb982](https://github.com/dhanesh/manifold/commit/eebb9827f3fc17e27f9abbc811fad136c64e0982))

## [2.18.0](https://github.com/dhanesh/manifold/compare/v2.17.1...v2.18.0) (2026-02-06)

### Features

* convert templates/examples to json+md, modernize prd generation ([89cc76b](https://github.com/dhanesh/manifold/commit/89cc76b7489f5339442960ec714168da14cd4877))
* enforce json+md schema validation across manifold lifecycle ([c673664](https://github.com/dhanesh/manifold/commit/c6736649a3a3ae09cb8f0420e46cf3b20a31c936))

### Bug Fixes

* **cli:** fix validate and show commands for json+md manifolds ([53e62aa](https://github.com/dhanesh/manifold/commit/53e62aa021816ea9518e7697c463e347dce23117))

## [2.17.1](https://github.com/dhanesh/manifold/compare/v2.17.0...v2.17.1) (2026-02-05)

### Bug Fixes

* **cli:** improve json+md format support across commands ([b46ea01](https://github.com/dhanesh/manifold/commit/b46ea01b55acbdf2172e9ab829db6c56ba1e946e))

## [2.17.0](https://github.com/dhanesh/manifold/compare/v2.16.0...v2.17.0) (2026-02-05)

### Features

* **cli:** add json manifold support and shell completions ([a4f8ddc](https://github.com/dhanesh/manifold/commit/a4f8ddc20c61ad57f11668628a56da4704428314))

## [2.16.0](https://github.com/dhanesh/manifold/compare/v2.15.1...v2.16.0) (2026-02-04)

### Features

* **schema:** use json as default format, yaml as legacy fallback ([3073802](https://github.com/dhanesh/manifold/commit/30738023b78a8c285161ea033dcc6c6cd4c79004))

## [2.15.1](https://github.com/dhanesh/manifold/compare/v2.15.0...v2.15.1) (2026-02-04)

### Bug Fixes

* **parallel:** add reason when parallelization is disabled due to low resources ([f47fa84](https://github.com/dhanesh/manifold/commit/f47fa84e95327b4276dc803e7b025d6f347f0108))

## [2.15.0](https://github.com/dhanesh/manifold/compare/v2.14.7...v2.15.0) (2026-02-04)

### Features

* **schema:** add json+markdown hybrid format for manifold validation ([75f19d8](https://github.com/dhanesh/manifold/commit/75f19d8c00d7994e1c92198ba151e7ee2208e663))

## [2.14.7](https://github.com/dhanesh/manifold/compare/v2.14.6...v2.14.7) (2026-02-01)

### Bug Fixes

* **security:** remove rule that caused 81 false positive leaks ([b4bcc03](https://github.com/dhanesh/manifold/commit/b4bcc039de8695dfd7abbcdf9c9a754d893d7acb))

## [2.14.6](https://github.com/dhanesh/manifold/compare/v2.14.5...v2.14.6) (2026-01-29)

### Bug Fixes

* **schema:** enforce tension.description validation and add schema quick reference ([3cdbcc3](https://github.com/dhanesh/manifold/commit/3cdbcc35ccb730d5916079cff2810c8e12340977))

## [2.14.5](https://github.com/dhanesh/manifold/compare/v2.14.4...v2.14.5) (2026-01-28)

### Bug Fixes

* **manifold:** add required schema fields to secret-detection ([cb0b0d0](https://github.com/dhanesh/manifold/commit/cb0b0d0ec7e42750ae01f7ef64b7ee21393bc731))

## [2.14.4](https://github.com/dhanesh/manifold/compare/v2.14.3...v2.14.4) (2026-01-28)

### Bug Fixes

* **ci:** simplify workflow, let security run independently ([3f9684e](https://github.com/dhanesh/manifold/commit/3f9684e211a90bfc2ac09bc5e1ff1c83c7cad387))

## [2.14.3](https://github.com/dhanesh/manifold/compare/v2.14.2...v2.14.3) (2026-01-28)

### Bug Fixes

* **ci:** use local path for manifold-verify workflow ([a155dde](https://github.com/dhanesh/manifold/commit/a155dde823e46a7df7aff4f33494a5f91a9fc2f1))

## [2.14.2](https://github.com/dhanesh/manifold/compare/v2.14.1...v2.14.2) (2026-01-28)

### Bug Fixes

* **ci:** add workflow_call trigger to security workflow ([ed3ccc8](https://github.com/dhanesh/manifold/commit/ed3ccc8fc21465a3c1a6ba51a321a2d4bc9b6821))

## [2.14.1](https://github.com/dhanesh/manifold/compare/v2.14.0...v2.14.1) (2026-01-28)

### Bug Fixes

* **security:** remove malformed gitleaks rule ([9358cb7](https://github.com/dhanesh/manifold/commit/9358cb746dd8efaec6fb54353c7d29ff48224989))

## [2.14.0](https://github.com/dhanesh/manifold/compare/v2.13.0...v2.14.0) (2026-01-28)

### Features

* **security:** add defense-in-depth secret detection ([265ec28](https://github.com/dhanesh/manifold/commit/265ec28270ae6248d8b1bd9e3c8cf63507c2132b))

## [2.13.0](https://github.com/dhanesh/manifold/compare/v2.12.0...v2.13.0) (2026-01-23)

### Features

* add pm workflow support with prd and user story generation ([6d8bbf1](https://github.com/dhanesh/manifold/commit/6d8bbf1a26b3aa2b8dbfad7f3f530f401e66a1e8))

## [2.12.0](https://github.com/dhanesh/manifold/compare/v2.11.0...v2.12.0) (2026-01-23)

### Features

* add light mode, templates, and usability improvements ([68255ca](https://github.com/dhanesh/manifold/commit/68255caa8f55a42d70a4701699169794538115b8))

## [2.11.0](https://github.com/dhanesh/manifold/compare/v2.10.1...v2.11.0) (2026-01-20)

### Features

* **install:** inject schema reference into user claude.md ([c520b2a](https://github.com/dhanesh/manifold/commit/c520b2a844a9697d4ba3d372ac566efab2bbc843))

## [2.10.1](https://github.com/dhanesh/manifold/compare/v2.10.0...v2.10.1) (2026-01-19)

### Bug Fixes

* **validate:** reduce false positives in cross-feature contradiction detection ([2803e96](https://github.com/dhanesh/manifold/commit/2803e96d5fc768f5304acf0b6414308071526999))

## [2.10.0](https://github.com/dhanesh/manifold/compare/v2.9.1...v2.10.0) (2026-01-19)

### Features

* **validate:** implement semantic cross-feature conflict detection ([fd28b1e](https://github.com/dhanesh/manifold/commit/fd28b1eb59512c2f817662a68f67f1272dd886ab))

## [2.9.1](https://github.com/dhanesh/manifold/compare/v2.9.0...v2.9.1) (2026-01-19)

### Bug Fixes

* **manifold:** add required fields to integration file ([67b064b](https://github.com/dhanesh/manifold/commit/67b064b454f425b3888f168389f26310cc41bb34))

## [2.9.0](https://github.com/dhanesh/manifold/compare/v2.8.0...v2.9.0) (2026-01-19)

### Features

* **validate:** add cross-feature detection, metrics, and parallel verification ([19eee1d](https://github.com/dhanesh/manifold/commit/19eee1db03d0b709c459efdab752807d1e050a19))

## [2.8.0](https://github.com/dhanesh/manifold/compare/v2.7.0...v2.8.0) (2026-01-19)

### Features

* **schema:** add v3 validation, conflict detection, and best practices ([a1b6314](https://github.com/dhanesh/manifold/commit/a1b63141c3703ee203ef599423505db000d839d5))

## [2.7.0](https://github.com/dhanesh/manifold/compare/v2.6.1...v2.7.0) (2026-01-17)

### Features

* **schema:** upgrade default manifold schema to v3 ([d552ef9](https://github.com/dhanesh/manifold/commit/d552ef96fecc306454562042afe6cf26928ed1db))

## [2.6.1](https://github.com/dhanesh/manifold/compare/v2.6.0...v2.6.1) (2026-01-16)

### Bug Fixes

* **cli:** read version from package.json instead of hardcoded value ([7094166](https://github.com/dhanesh/manifold/commit/70941663e8fca50b0c031422e6d4d869adfb3eb9))

## [2.6.0](https://github.com/dhanesh/manifold/compare/v2.5.2...v2.6.0) (2026-01-16)

### Features

* **cli:** add graph/solve commands, caching, and real-time updates ([906118f](https://github.com/dhanesh/manifold/commit/906118f2b9974f329f075a097519e5758be2224f))

## [2.5.2](https://github.com/dhanesh/manifold/compare/v2.5.1...v2.5.2) (2026-01-16)

### Bug Fixes

* **ci:** handle non-zero exit codes in manifold-verify workflow ([7b56ffa](https://github.com/dhanesh/manifold/commit/7b56ffa3bbc3ec5e273a06cbd127928fbefc46ad))

## [2.5.1](https://github.com/dhanesh/manifold/compare/v2.5.0...v2.5.1) (2026-01-16)

### Bug Fixes

* **release:** use semantic-release-action to properly expose outputs ([b84db18](https://github.com/dhanesh/manifold/commit/b84db18408dafdf41485e93df996606663e0eade))

## [2.5.0](https://github.com/dhanesh/manifold/compare/v2.4.0...v2.5.0) (2026-01-16)

### Features

* add v3 schema with temporal non-linearity and reality grounding ([92ed795](https://github.com/dhanesh/manifold/commit/92ed7953ad9d32d333c81c6e2f48c846dbcd13fa))

## [2.4.0](https://github.com/dhanesh/manifold/compare/v2.3.0...v2.4.0) (2026-01-16)

### Features

* **parallel:** integrate auto-suggester hook with m4-generate ([7771344](https://github.com/dhanesh/manifold/commit/7771344fc802b632c3488618daabd76676e08578))

## [2.3.0](https://github.com/dhanesh/manifold/compare/v2.2.1...v2.3.0) (2026-01-16)

### Features

* **install:** auto-detect latest version from github api ([2b80c04](https://github.com/dhanesh/manifold/commit/2b80c046b0f2e0cb4b89832f5c1c8e32944e32c3))

## [2.2.1](https://github.com/dhanesh/manifold/compare/v2.2.0...v2.2.1) (2026-01-16)

### Bug Fixes

* **tests:** resolve parallel test failures ([6c3996e](https://github.com/dhanesh/manifold/commit/6c3996e819d87a40c21346ef82e89172d801ae4f))

## [2.2.0](https://github.com/dhanesh/manifold/compare/v2.1.2...v2.2.0) (2026-01-16)

### Features

* **parallel-agents:** add parallel task execution with git worktrees ([4670e72](https://github.com/dhanesh/manifold/commit/4670e728b209768b737c9cd66b7ea34e29f19d10))

## [2.1.2](https://github.com/dhanesh/manifold/compare/v2.1.1...v2.1.2) (2026-01-15)

### Bug Fixes

* skip anchor files in ci workflow validation ([0a6d0c7](https://github.com/dhanesh/manifold/commit/0a6d0c758e7af10411ec9c29299e2d7796d1c81c))

## [2.1.1](https://github.com/dhanesh/manifold/compare/v2.1.0...v2.1.1) (2026-01-15)

### Bug Fixes

* exclude anchor and verify files from validation list ([e292ef5](https://github.com/dhanesh/manifold/commit/e292ef5ec862cb845d1d65162d3baaceec90d781))

## [2.1.0](https://github.com/dhanesh/manifold/compare/v2.0.0...v2.1.0) (2026-01-15)

### Features

* add automated release pipeline with conventional commits ([8da089f](https://github.com/dhanesh/manifold/commit/8da089f9041a5406dba6f0cb085f9c1b05d26a9f))

## [2.0.0](https://github.com/dhanesh/manifold/releases/tag/v2.0.0) (2026-01-15)

### Added

- **Native CLI** - Fast, deterministic operations without AI round-trips
  - `manifold status` - Show manifold state (<100ms response time)
  - `manifold validate` - Validate schema with exit codes for CI/CD
  - `manifold init` - Initialize new manifold with v2 template
  - `manifold verify` - Verify artifact existence and coverage
  - `--json` flag for machine-readable output
  - `--no-color` and `--force-color` for output control

- **GitHub Action** - CI/CD integration for automated verification
  - Reusable workflow: `dhanesh/manifold/.github/workflows/manifold-verify.yml`
  - Schema validation on push/PR
  - Artifact coverage reporting
  - Optional strict mode with `fail-on-gaps`

- **Schema v2** - Enhanced manifold structure
  - `schema_version: 2` field for forward compatibility
  - `iterations[]` array for tracking workflow progress
  - `convergence{}` object for completion status
  - Backward compatible with v1 manifolds

- **Integration Phase** (`/m6-integrate`)
  - Wire generated artifacts together
  - Identify integration points
  - Produce actionable wiring checklist

- **Iteration Tracking**
  - Full history of manifold phases
  - Timestamps and results for each iteration
  - Convergence detection when all invariants satisfied

- **Auto-dependency Detection** (`--auto-deps`)
  - Scan constraint statements for implicit dependencies
  - Surface hidden dependencies automatically
  - Flag blocking dependencies for prioritization

### Changed

- `/m-status` now shows iteration history with `--history` flag
- `/m5-verify` supports `--artifacts` mode for artifact existence checking
- Install script now downloads CLI binary for current platform

### Technical Details

- CLI built with Bun + TypeScript + Commander.js
- Single binary distribution via `bun compile`
- 39 tests covering parser, schema validation, and output formatting
- Supports darwin-arm64, darwin-x64, linux-x64, linux-arm64

## [1.0.0](https://github.com/dhanesh/manifold/releases/tag/v1.0.0) (2026-01-10)

### Added

- Initial release
- Core slash commands: `/m0-init`, `/m1-constrain`, `/m2-tension`, `/m3-anchor`, `/m4-generate`, `/m5-verify`, `/m-status`
- Constraint categories: Business, Technical, UX, Security, Operational
- Constraint types: INVARIANT, GOAL, BOUNDARY
- Tension analysis with resolution strategies
- Backward reasoning from outcomes
- Artifact generation with constraint traceability
- Context preservation hook for Claude Code
