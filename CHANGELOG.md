# Changelog
All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## unreleased
### Added
- `SIAImageSearchModal.tsx` : label filter rework, chips to pills and collapse to a single truncated row with overflow driven expand/collapse toggle. Added a label-name search filter for the chip filtering live and scopes select/deselect to the matches, added a selection counter.
## [4.2.0] - 2026-12-02
### Added
- `Control.tsx` : Mia control preselcts the label actually used in the current chunk (fallsback to proposed label), adds a reset-to-prposed label button, hide zoom/label controls when no images are shown.
- `MiaTypes.ts` : MiaImage an the optional labelIds field matching the serialized per-image labels added.
- `inout.py` : mia_request_again for imageBased annotasks now chunks by img_lbl column of the dataset export and not by sim_class ,images now are grouped by sameimage label and created Mia proposes this label.
- `db/access.py` : Added get_first_chunk_id mirrors get_latest_chunk_id with ascending order used by MIA "go to first" to resolve the annotator's earliest exisitng chunk instead of hard coding.
- `miaUpstreamRules.ts` : Added MIA upstream-template rules — resolves the MIA annotask's feeding pipeline script (`request_annos.py` / `request_annos_again.py` / `cluster_using_prev_stage.py`) to `typeLocked` / `proposedLabelApplicable` gating (default: unlocked / applicable).
- `pipeline_util.tsx` , `AnnoTaskModal.tsx` , `AnnoTaskTabs.tsx` , `TabAdaptConfiguration.jsx` , `SelectMiaConfiguration.tsx` , `SelectMIAConfiguration.jsx` : MIA annotask configuration is now gated by the upstream template — the "Show proposed label" toggle is disabled with an explanatory tooltip where the template can't propose a label (stale `showProposedLabel: true` configs are auto-corrected to false), and the annotation type dropdown is locked where the template fixes it; MIA config texts cleaned up (no leading dashes / duplicate headings).
- `Control.tsx` : MIA control adds an "Undo to saved label" button that restores the dropdown to the majority-saved label of the current chunk before an unsubmitted change (always rendered; disabled until the chunk has a saved label or nothing to undo); the reset-to-proposed-label button moved to a paperclip icon and is hidden when the annotask provides no proposed label (showProposedLabel off).
- `MiaEndpoint.py` , `MiaBusiness.py` , `MiaTypes.ts` , `mia.tsx` , `Control.tsx` , `MIAGalleryModal.tsx` , `NewMIAImage.tsx`: Added MIA imageBased junking — `PATCH /api/mia/junk` flips `image_anno.is_junk` (flag-only, label/submit flow untouched), chunk-level toggle junks all included images of a chunk, per-image toggle in the zoomed gallery works on included and excluded images, junked images show a greyed-out "Marked as Junk" overlay.
- `NavigationButtons.tsx` , `SiaWrapper.tsx` : Added to SIA navigation jum-to-first / jump-to-last buttons.  buttons are always rendered and disabled at their boundary.
- `RiA/ReviewRiA.tsx` , `RiA/RiAGridImage.tsx` , `RiA/ReviewImageModal.tsx` , `AnnoTask/ReviewPage.tsx` : Added RiA a switchable grid review mode for annotask reviews. All annotated images in one zoomable grid, single click opens the single-image review in a modal without navigation, image search filters the grid, per-visit Image/Grid switch in the toolbar.
- `RiA/RiA.scss` : styles added
- `SiaWrapper.tsx` : Added `isSingleImageReview` (hides navigation/search/filter buttons) and the `extraToolbarButtons` toolbar slot.
- `db/access.py` , `AnnotasksBusiness.py` , `dataset_review.tsx` , `imageSearch.tsx` , `de.json` , `en.json` : `GET /api/annotasks/{id}/review/images` now returns per-image `isJunk` for the RiA grid junk overlays (golden re-recorded), `restrictImageListToFilter` is generic now, new `review` locale keys.
- `DataBusiness.py` , `RiA/RiAGridImage.tsx` , `RiA/ReviewRiA.tsx` : Added helper to convert hex label colors, `drawAnno=true` now returns 2D annotations drawn in their label colors with label names (unlabeled in red with "no label") and an eye-toggle in the RiA grid toolbar to switch them on/off (default on).
- `RiA/ReviewImageModal.tsx` , `RiA/ReviewRiA.tsx` , `SiaWrapper.tsx` : Added prev and next navigation to the RiA review modal arrows and arrow keys step through the filtered grid list (white icons, hidden at the boundaries, toast "End of annotated images." on the last image) and canvas key navigation is disabled in the modal which also fixes a blank canvas stall on arrow press.
- `RiA/RiAPagination.tsx` , `RiA/ReviewRiA.tsx` : Added pagination with an Amount dropdown to the RiA grid.
- `AnnoTask/ReviewPage.tsx` , `Datasets/ReviewPage.tsx` , `RiA/ReviewRiA.tsx` : Added staying on the same image when switching between image and grid review in both directions.Added keeping the grid preferences (Amount, zoom, annotations toggle) when toggling views.
- `RiA/RiAGridImage.tsx`: Added highlighting the reviewed image and scrolling it into view in the grid.
- `SiaWrapper.tsx` , `RiA/ReviewImageModal.tsx` , `RiA/ReviewRiA.tsx` : Added onAnnoDataChanged fired from SiaWrapper any mutation response invalidates the edited image's miaImage thumbnail query for a live RiA grid.
- `SiaBusiness.py` : Added imgJunkUpdates bulk action to the review update, one PUT per annotask junks or unjunks a list of image ids with a single commit and one anno task stats update.
- `dataset_review.tsx` , `RiA/ReviewRiA.tsx` , `RiA/RiAGridImage.tsx` : Added multi-select with bulk junk/unjunk to the RiA grid — per-cell checkboxes stay page scoped, the annotask section header checkboxes select the whole annotask across pages and junking sends one bulk request per annotask, page select-all flips between outline and solid square-check icons and page, Amount and filter changes reset the selection instead of locking the toolbar.
- `RiA/ReviewRiA.tsx` : Bulk junk now awaits all annotask calls and refetches once with a spinning disabled junk button.
### Fixed
- `RiA/RiAGridImage.tsx` : Fixed the active outline turning grey on junked grid cells.
- `inout.py` : fixed `mia_request_again` with CSV dataset exports now parses stringified list cells and skips image-only rows, treats NaN `img_is_junk` as missing instead of -1.
- `script.py` : `report_script_err` rolls back the session before commiting the error state so pending objects no longer mask the real script error.
- `DataBusiness.py` : fixed MIA `annoBased` image config serving dtype aware crops now work for (point and BBox annos too),
and annotask config is now evaluated server-side for `drawAnno` (even visible for point annotations) and `addContext` works now.Both of these were dead features previously.
- `MiaBusiness.py` : Fixed MIA annoBased back-navigation now prev/first/latest no longer crashes.
- `MiaBusiness.py` : Fixed MIA back-navigation edge cases — `mia/prev?currentChunkId=-1` no longer 500s for annotators without own annotations, back-navigation skips empty chunk ids (gaps, e.g. after stale-lock release) to the nearest earlier chunk instead of blanking, empty responses always carry the full `chunk` payload, and the finish-screen response only reports `hasPrev` when the annotator actually has previous chunks.
- `AnnotasksBusiness.py` : MIA annotask config updates are validated saving a configuration whose annotation type has no items to annotate (e.g. `annoBased` on a task with only image labels) is rejected before anything is persisted.
- `AnnotasksEndpoint.py` : `PUT /api/annotasks/{id}/config` returns a 400 with the rejection message when a configuration update is rejected.
- `anno_task.tsx` : `useUpdateConfig` no longer fires the error toast for validation rejections (400) those show inline in the modal and other failures now include the server message.
- `TabAdaptConfiguration.jsx` : Adapt Configuration shows a dismissible inline error when a configuration change is rejected, and clears it on the next successful save.
- `SelectMIAConfiguration.jsx` : A failed configuration change is reverted in the modal, so the dropdown no longer shows an unsaved selection after a rejected save.
- `SiaWrapper.tsx` , `imageSearch.ts` , `AnnoTask/ReviewPage.tsx` , `Datasets/ReviewPage.tsx` : Fixed SIA breaking in annotation/dataset review when leaving the active image-search filter via the image sidebar and then navigating with arrow keys (TypeError → endless spinner). Search-mode navigation is only active while the current image is part of the filtered results (falls back to normal navigation otherwise), the image sidebar is restricted to the filtered images while the search is active, and the search helpers handle out-of-filter lookups safely (also fixes the silent ArrowRight jump to the first search result).
- `SiaWrapper.tsx` : Fixed the endless SIA spinner after "Create BBox of annotation" IS CLICKED.
- `SiaWrapper.tsx` : Fixed redundant fire of polygonOperations request( lost-sia used to autoselect the just created result annotation of polygon operation and fire same polygon operation with this resulatnt polygon as second operand) now using ref this auto-selection is detected and ignored.
- `Datasets/ReviewPage.tsx` , `RiA/ReviewRiA.tsx` , `RiA/ReviewImageModal.tsx` , `RiA/RiA.scss` , `ViewModeSwitch.tsx` , `dataset_review.tsx` : Added RiA grid review mode for dataset reviews all annotated images of the dataset in per-annotask sections, the single-image modal resolves the image's own annotask, the image search filters the whole dataset and the Image/Grid switch now lives in a shared ViewModeSwitch used by both review pages.
- `db/access.py` , `DatasetBusiness.py` : `GET /api/datasets/{id}/review/images` now returns per-image `isJunk` for the RiA grid junk overlays (golden re-recorded).
- `RiA/RiAGridImage.tsx` : Fixed the active outline turning grey on junked grid cells.
- `ReviewRiA.tsx` : Fixed stale thumbnails and review data after editing an image,closeModal now invalidates the miaimage and getsiareviewannos caches so the grid refetches immediately.
- `RiA/ReviewRiA.tsx` : Fixed the clear filter tooltip crash with no filter active, the select all icon now switches outline/solid and the section header tooltip matches its checked state.
- `RiA/ReviewImageModal.tsx` : Review modal now holds the previous image data on next image so the canvas stays mounted and keeps fullscreen.
- `SiaWrapper.tsx` : Fixed blank page on cross annotask navigation in dataset review by holding the previous labels while the new ones load.
### Changed
- `MIAGalleryModal.tsx` : Changed the junk button position.
- `RiA.scss` : Made the position of review toolbar sticky.
- `DataBusiness.py` : Added label colored fills to the drawn 2D annos on the RiA grid thumbnails, unlabeled annos fall back to the lost-sia default color (#46aed7) like the modal instead of red.

## [4.1.2] - 2026-10-21
### Added
- `.opencode/command/golden-tests.md` + `.opencode/skills/golden-tests/` : Added the `/golden-tests` command and `golden-tests` skill — generates golden-snapshot test coverage for new API endpoints (appends RouteSpec entries to the existing specs file) and new namespaces (creates specs file, runner, golden dir, and MIGRATED registration), with harness references (harness map, namespace flow, spec patterns) and record/verify hand-off commands.
- SIA annotations: reintroduced the `minArea` annotask configuration — annotations (bbox/polygon) smaller than the configured minimum are rejected with a warning toast. Requires lost-sia >= 3.4.1; enforcement is active in annotation mode only.
- `logic/pipeline/service.py` : Annotasks without an instruction are stored as NULL so added guard to `create_anno_task` so instruction_id set to -1 is normalized.
- `anno_task.tsx` :PUT `/config` Annotask config now shows success and error toasts previously silent.
- `SiaWrapper.tsx` : Added new props onAnnoCreationRejected and onPolygonOperationInterrupted and a func resetPolygonOperationState.
### Fixed
- `controllers/annotasks/AnnotasksEndpoint.py` : Fixed the UpdateConfigRequest schema signature to not have id, Also added the same in the test specs signature.
- `logic/pipeline/cron.py` : Fixed pipelines failing to start after re-importing a project from a browser-renamed zip (e.g. `found(1) (Copy).zip`) — script paths in the generated start/debug commands are now shlex-quoted.
- `controllers/filebrowser/FileBrowserEndpoint.py` : Fixed lsTest to return typed 400/404 error messages for invalid connection strings, missing paths and relative paths on file datasources instead of raw 500s.
- `controllers/filebrowser/FileBrowserBusiness.py` : Fixed the datasource delete endpoint to read the flat `fs.id` payload matching the frontend — breaking: the old table-row payload shape is no longer accepted on `/fb/delete`.
- `controllers/filebrowser/FileBrowserEndpoint.py` : `SaveFsRequest.visLevel` is now optional — datasource edits sent no visLevel and were rejected with a 422.
- `frontend/lost/src/containers/DataSources/` : Fixed Datasource page UI — the table refreshes after saving/deleting a datasource, edit/delete operate on the datasource object instead of the table-row wrapper, Save is disabled until the connection test succeeds, and failed file-browser listings show an error instead of spinning forever.
- `controllers/pipeline/` : Fixed pipeline project import (zip/git) returning failures as plain 200 strings — validation errors now come back as HTTP 400 with the server message, and the success response lists which templates were created vs updated (`logic/pipeline/template_import.py` tracks them).
- `containers/Pipelines/AddPipelineProject.jsx` : Fixed import toasts — server error messages are surfaced on failure and the success toast lists added vs updated templates; the template list refreshes after import.
- `containers/Users/GroupsTable.tsx` : Fixed the group table not refreshing after creating a group (and the input not clearing), which invited duplicate groups.
- `controllers/annotasks/`, `controllers/dataset/`, `controllers/sia/SiaBusiness.py`, `db/access.py` : Fixed annotation review (annotask + dataset) progress and next/prev boundaries count only annotated (labeled/junk) images, navigation skips annotasks without reviewable images instead of crashing, and "no annotation found" is a proper 400 instead of a 200 string.
- `api/dataset/dataset_review.tsx` + both `ReviewPage.tsx` : Fixed the review page silently retrying forever on server errors — failures now show an error alert with a retry button.
- `containers/AdminArea/InferenceModelConfigModal.tsx` : Fixed the inference model dialog — saving works again (validation now on display name + Triton server URL), the form no longer resets while the modal is closed, and task/model-type selections are applied instead of being silently dropped.
- `containers/Annotation/AnnoTask/WorkingOn.jsx` : Fixed "Started at" showing Invalid Date on the annotask card — reads `created_at` from the `/annotasks/working` response instead of the non-existent `createdAt` key.
- `controllers/sia/` + `frontend/lost/src/` : Fixed review-mode image junking junk sent from review screens hit `PATCH /api/sia`, which resolves the annotask from the acting user's `choosen_anno_task` (None for reviewers crashes with 500 and unrelated SIA task) to now review junk goes to `PUT /pipeline/element/{id}/review` (Designer-guarded, correct task context, keeps original annoTime) `update`/`update_one_thing` raise `SiaNoAnnoTaskError` clean 404 instead of a crash when there is a stale annotask entry in the `choosen_anno_task` db table.
- `AnnotasktsEndpoint.py` , `DataEndpoint.py` and `SiaEndpoint.py` : Fixed review mode access issue for user with just DESIGNER role. widened endpoints that are used in review too to have role guard as ANNOTATOR and DESIGNER.
- `Depenedencies.py` : Fixed has_role check in `required_role` to now check multiple roles.
- `logic/pipeline/service.py`,`Toolbar.jsx` : Fixed pipeline regeneration replaying stale creation-time settings the regenerate request now carries `sourcePipeId` and the backend overlays the source pipeline's live values (annotask configuration, assigned group, instruction, storage settings, script arguments, datasource, loop) onto the start definition before instantiating and storing the new pipeline.
- `AnnoTaskModalUtils/SelectMIAConfiguration.jsx` , `AnnoTaskModalUtils/SelectSIAConfiguration.jsx` : Fixed annotask "Adapt configuration" edits visually reverting. in MIA reselecting a selected dropdown item in configuration no longer fires a save PUT.
- `anno_task.tsx` : "Adapt Configuration" modal reopening with pre-edit config for some seconds, added invalidation to useUpdateConfig to fix this.
- `api/label.tsx` : Fixed label tree import not appearing in table until hard reload issue. label-tree get query refetched on file-picker close.
- `SiaWrapper.tsx` : fixed the issue of SIA annotask config not being applied to the annotask .now passing allowedTools and defaultConfig to lost-sia Sia.tsx.
- `SiaWrapper.tsx` : fixed polygon operations staying applied when they fail issue or when their result is rejected. new callbacks now added to lost-sia to reset the operation mode.
- `api/polygon_operations.tsx` : Fixed polygon operation requests failing silently on network errors.
- `SiaWrapper.tsx` : Fixed polygon operations and open filter options being available when the edit action is toggled off.

## [4.1.1] - 2026-10-02
### Added
- Added [AGENTS](./AGENTS.md) for agentic software development
- Added [AGENTS](./backend/tests/AGENTS.md) domain reference for the golden-snapshot harness
- Added [AGENTS](./backend/AGENTS.md) scoped instructions for the backend
- Added [AGENTS](./frontend/AGENTS.md) scoped instructions for the frontend

## [4.1.0] - 2026-10-02
### Added
- `tests/architecture/test_layering.py` : Added layering guard test (to test the CCB split)
- `controllers/Dependencies.py` : contains all changes that were previously in `controllers/auth/dependencies.py` (all endpoint layer wiring: `get_current_user`/`require_role`)
- `controllers/AuthorizationService.py` : resource level authorization util
- sia_specs.py added 4 new specs to this
- `Dependencies.py` : added annotask resource guards and the inline `may_access_pe` / pipe-manager checks moved out of AnnotasksBusiness as standard-body 403 guards.
- `backend/lost/README.md` : added documentation of new backend architecture split into Controller,Coordination and Business Layers.
### Fixed
- `controllers/PipelineEndpoint.py` : Fixed updateArguments/ endpoint which wasn't working in FastAPI to use Request instead of bytes.
- `comparator.py` : strips the `vary` in headers now. -Starlette CORS behaviour change after rebuild caused tests to fail
- `label_specs.py` : fixed malformed label-import CSV fixture (missing idx column) the import spec had silently recorded 500s.
- `statistics_specs.py` : skipped the personal stats endpoint test as it changes frequently.
- `controllers/user/UserCoordination.py` : fixed the the long_lived_user to long_lived_token.(method name mismatch).
- `controllers/dataset/DatasetCoordination.py` : fixed dataset module `delete_dataset_export` to use delete_dataset instead of delete_export. (could deleted unrelated dataset on id collision)
### Changed
- `backend/lost/` : renamed package from `lost/api` to `lost/controllers/` as prep for th phase 2 CCB split (only rename , no functional changes). Refactored and updated the imports from `lost.api` to `lost.controllers`.
- `backend/lost/controllers/auth/` : normalized the auth business layer to the Phase 2 CCB naming convention style (moved from `openid_service.py` to `OpenidBusiness.py` and updated all importers).
- `LabelCoordination` reduced to thin per-route delegation (OpenidCoordination style)
- visibility scoping and domain logic moved into `LabelBusiness` (calls the shared `AuthorizationService` util)
- `LabelEndpoint` reduced to declarative one-liner handlers with coordination service injected via Dependencies.py
- `Exceptions` changed to use a DomainError (base class for exceptions) and is mapped by global handlers registered in `fastapi_app.py`
- `backend/lost/controllers/group/` :  split group module to the v3 CCB pattern: new `GroupBusiness.py` (group CRUD + self-describing `DomainError`s for name-required/duplicate/not-found, including the instance-level `http_body` override for interpolated legacy bodies), thin `GroupCoordination.py`, declarative `GroupEndpoint.py` wired via `get_group_coordination` in `Dependencies.py`.
- `controllers/worker/` : split worker module to CCB pattern (`WorkerEndpoint.py`,`WorkerCoordination.py`,`WorkerBusiness.py`)
-  `controllers/config/` and `controllers/statistics/` : split config and statistics to CCB split pattern.
- `controllers/instructions/` : split InstructionEndpoint into Endpoint, Coordination and Business pattern.
- `controllers/instructionmedia/` : split into three layers Endpoint, Coordination and Business.
- `controllers/data/` : split data into 3 layers endpoint, business and coordination.
- `controllers/inference_model` : split data into 3 layers CCB pattern.
- `controllers/user` : split UserEndpoint into 3 layers CCB pattern.
- `controllers/filebrowser` : split FileBrowserEndpoint into 3 layer CCB pattern.
- `controllers/mia` : split MiaEndpoint is now split into three parts according to the CCB architecture.
- `controllers/sia` : split SiaEndpoint into 3 layer CCB pattern.
- `controllers/dataset` : split DatasetEndpoint into 3 layer CCB pattern.
- `controllers/pipeline` : split PipelineEndpoint into 3 layer CCB pattern.
- `controllers/annotasks` : split AnnotasksEndpoint into 3 layer CCB pattern.
- `group,label` modules migrated to endpoint-side exception handling `Business` raises plain domain errors, `Endpoint` builds legacy error responses (generalized error responses) using `Responses.py`
- error-path specs added to test_specs, group/label/statistics goldens re-recorded to current DB state.
- `inference_model` module migrated to business pure logic and endpoint raises exceptions build from error responses using Responses.py.
- added test specs for inference_model.
- `user` module migrated to business pure logic and endpoint raises exceptions build from error responses using Responses.py.
- the `instructions` module (role checks moved to endpoint(thinking of making it more generalized), 4 error-path specs added) business pure logic and endpoint raises exceptions and endpoint catches it.
- `data` module migrated to business pure logic and endpoint raises exceptions build from error responses using Responses.py added one extra test spec to test exception.
- `filebrowser` module migrated to endpoint-side exception handling business raises plain domain errors, endpoint builds legacy 401/403 string and 200 error-dict responses via `Responses`
- lsTest local-fs role check moved to the endpoint (savefs check kept in business fires only on fs creation) 2 role-quirk error-path specs via a fresh designer-without-admin token.
- `sia` module migrated to endpoint-side exception handling. Business layer raises plain domain errors, endpoint build the errpr responses via Responses.py.
- `dataset` module migrated to endpoint-side exception handling business raises plain domain errors, endpoint builds legacy plain-text and JSON responses via `Responses`, 3 error-path specs added.
- `pipeline` migrated to endpoint-side exception handling business raises plain domain errors, endpoint builds legacy 403/404/400/500 responses via `Responses` visibility-conditional role checks kept in business and 3 error-path specs added.
- `annotasks` module migrated to endpoint-side exception handling, 4 error path test specs added
- `instructionmedia` module migrated to endpoint side exception handling and 4 error path test specs added to instructionmedia_specs.py.
- `lost/logic/project_config.py` moved to `lost/controllers/config/ProjectConfig.py` for logic repo cleanup.
- `controllers/Exceptions.py` : DomainError is now having no HTTP vocabulary just a bare marker and NotAuthorizedError keeps the standard 403 mapping as a globally handled error.
- `fastapi_app.py` :  global DomainError handler narrowed to `NotAuthorizedError` (guard type only), un-transcribed module errors fail loudly (500 + log).
### Removed
- `services/` directory removed.
- `auth/exceptions.py` : moved MisconfiguredException to OpenidBusiness.py
- removed the 38 dead Flask-era restx reference files, 2 annotasks JSON fixtures , triton preserved , dropped unused imports.
- removed dead schema code from InferenceModelEndpoint.py 
- removed following for cleanup of `lost/logic/` : `report.py`, `logic/clitest/` , `logic/statistics/` (moved to StatisticsBusiness).

## [4.0.0] - 2026-09-16
### Added
- `backend/tests/` : Added golden-snapshot API comparison harness for the Flask→FastAPI migration (P0). Records Flask's API responses as reference snapshots and replays them against FastAPI to verify behavioral equivalence. Includes `conftest.py` with JWT minting, `helpers/` (client, comparator, recorder, seed), and parametrized comparison tests for the `user` namespace.
- `backend/run_snapshots.sh` : Added one-command wrapper script that ensures compose stack is up, runs idempotent DB seed (`initlost.py`), and executes the golden-snapshot pytest suite inside the backend container. Supports `--record` (re-capture snapshots), `--cleanup` (force-remove test data), and `--verbose` (show container logs after run).
- `backend/.dockerignore` : Added `tests` so the golden-snapshot suite is not shipped in the production Docker image.
- `compare/{sia,annotask,dataset,system,worker,config,statistics}_specs.py` : Added namespace request specs, reversible mutation helpers.
- `compare/{group,instructions,data,instructionmedia}_specs.py` : Added new namespace request specs, reversible mutation helpers.
- `backend/tests/compare/` : Added parametrized comparison tests for following covered namespaces (`test_{user,sia,annotask,dataset,system,worker,config,statistics,group,instruction,data,instructionmedia}_compare.py`). More namespaces to the harness added mia,label,filebrowser, pipeline.
- `init_test_data.py` : Added as test data seeder for the golden-snapshot harness.
- `lookups.py` : has shared lookup helpers for test specs.
- `backend/tests/helpers/recorder.py` : Added binary response handling — stores content_type + SHA256 + size as JSON-serializable metadata instead of raw bytes; `comparator.py` compares the metadata dict. Unlocks CSV export and binary download specs.
- `backend/tests/helpers/recorder.py` : Added multipart file upload handling — merges form data + file objects with `content_type=multipart/form-data`. Unlocks label CSV import and filebrowser upload specs with cleanup.
- `backend/tests/` : Un-skipped 7 mutation specs (logout, PATCH instruction, 3 DELETEs, 2 POST exports) using reversible-mutation and create-then-DELETE patterns with cleanup; un-skipped label CSV export and 2 upload specs. Coverage now 96 active tests across 16 namespaces.
- `backend/` : added FastAPI deps to `pyproject.toml`, created `lost/db/session.py` (shared engine + `get_db()` dependency)
- Added  stdlib `logging.getLogger` instead of `flask.current_app.logger` from `logic/sia.py` + 3 endpoint files.
- `backend/` : added Traefik routing for FastAPI docs (`/docs` → port 8000, priority=100), updated `entrypoint.sh` to start uvicorn alongside Flask (1 worker)
Added `create_jwt_pyjwt()` to LoginManager, PyJWT-based token creation.Same structure as flask-jwt-extended.
- Added new `api/auth/dependencies.py` : Added `get_current_user` function which decodes the jwt via PyJWT (can decode both create_jwt(flask-jwt-extended) and creat_jwt_pyjwt in login_manager.py ) and checks blacklist,loads User and `required_role` that checks roles for the current user and raises exception.
- `backend/` : P1.2: migrated `system` namespace to FastAPI.
- Added `SystemEndpoint.py` which uses FastAPI.
- added per-spec target field with central `migration_status.py` registry.
- `backend/` : P1.2 namespace migrations — each namespace cut over atomically: new `<Name>Endpoint.py` FastAPI router (restx `fields` models → Pydantic schemas, `@jwt_required()` → `Depends(get_current_user)` / `Depends(require_role(...))`, `api.abort()` → `HTTPException`), router registered in `fastapi_app.py`, Traefik label added in `compose.yaml` (namespace `PathPrefix` + priority=100 → FastAPI), namespace removed from Flask's `app.py`, namespace added to the `migration_status.py` MIGRATED registry so its golden-snapshot specs replay against FastAPI.
- `backend/lost/api/worker/` : migrated `worker` namespace to FastAPI (`WorkerEndpoint.py`).
- `backend/lost/api/label/` : migrated `label` namespace to FastAPI (`LabelEndpoint.py` — label tree CRUD + CSV export/import).
- `backend/lost/api/group/` : migrated `group` namespace to FastAPI (`GroupEndpoint.py`).
- `backend/lost/api/user/` : migrated `user` namespace to FastAPI (`UserEndpoint.py`).
- `backend/lost/api/filebrowser/` : migrated `filebrowser` namespace to FastAPI (`FileBrowserEndpoint.py` — file I/O, multipart uploads; upload endpoint snapshot re-recorded because Flask's upload tests were broken).
- `backend/lost/api/instructions/` : migrated `instructions` namespace (4 endpoints) to FastAPI (`InstructionEndpoint.py`).
- `backend/lost/api/statistics/`, `backend/lost/api/config/` : migrated `statistics` and `config` namespaces to FastAPI (`StatisticsEndpoint.py`, `ConfigEndpoint.py`).
- `backend/lost/api/data/` : migrated `data` namespace to FastAPI (`DataEndpoint.py` — base64 image responses).
- `backend/lost/api/dataset/` : migrated `datasets` namespace to FastAPI (`DatasetEndpoint.py` — parquet exports, review flows).
- `backend/lost/api/sia/` : migrated `sia` namespace to FastAPI (`SiaEndpoint.py` — polygon ops, thumbnails, most logic-heavy).
- `backend/lost/api/mia/` : migrated `mia` namespace to FastAPI (`MiaEndpoint.py` — multi-image annotation).
- `backend/lost/api/pipeline/` : migrated `pipeline` namespace to FastAPI (`PipelineEndpoint.py`).
- `backend/lost/api/annotasks/` : migrated `annotasks` namespace to FastAPI (`AnnotasksEndpoint.py` — largest business surface).
- `backend/lost/api/instructionmedia/` : migrated `instructionmedia` `/media` namespace to FastAPI (`InstructionMediaEndpoint.py`).
- `backend/lost/api/inference_model/` : migrated `inference_models` namespace to FastAPI (`InferenceModelEndpoint.py`) and fixed seed test script issues.
- `backend/lost/db/redis.py` : added Redis-backed JWT blacklist/revocation store replacing Flask's in-memory blacklist, used by `login_manager.py` and `UserEndpoint.py` to revoke or check JWT validity (P1.3).
- `backend/tests/auth/` : added OpenID mock-test harness — Phase 1: all 7 Flask OpenID mock tests pass (`conftest.py`, `mocks.py`, `test_openid_flask.py`); Phase 2: `OpenidEndpoint.py` migrated to FastAPI and the same 7 test cases pass via `test_openid_fastapi.py` (minimal FastAPI app + fully mocked IDP: fake token endpoint, fake JWKS client, RSA-2048-signed id_tokens).
- `backend/tests/compare/inference_model_specs.py`, `test_inference_model_compare.py` : added inference_model comparison specs/tests and 8 golden snapshots recorded from pre-migration Flask; seeded test inference model (`compare_test Dummy YOLO`) via `init_test_data.py`.
- `backend/tests/` : harness coverage now 100 active comparison specs across 17 namespaces plus 7 active OpenID mock tests; 40 specs intentionally skipped with documented reasons (non-deterministic, destructive or manually verified).
- `backend/tests/README.md` : added test-suite documentation (harness flow, how to run, comparison modes, adding new coverage).
### Fixed
- `backend/tests/helpers/recorder.py` : Fixed empty-body handling for 204 No Content responses.
- fixed recorder for FastAPI TestClient compatibility.
- `backend/lost/api/user/UserEndpoint.py` : fixed null `group_id` crash by guarding `ug.group and ug.group.is_user_default` in `_user_to_dict`, `get_users` and `delete_user`.
- `backend/lost/api/annotasks/AnnotasksEndpoint.py` : fixed `get_annotasks` query param aliases to match Flask's params and re-recorded the `GET_annotasks_paged.json` golden snapshot.
- `backend/lost/api/annotasks/AnnotasksEndpoint.py` : fixed `/working` endpoint to use snake_case keys similar to the Flask implementation — the "Working On" annotask card and statistics chart show proper pipeline details again.
- `backend/lost/api/annotasks/AnnotasksEndpoint.py` : fixed the annotask review search endpoint.
- `backend/lost/api/annotasks/AnnotasksEndpoint.py` : fixed annotask export download (`get_anno_task_export(anno_task_export_id=...)` keyword) and exports list marshaling to emit Flask-style `id` / `annotaskProgress` keys — fixes `undefined%` Annotask Progress in the exports table.
- `backend/lost/api/dataset/DatasetEndpoint.py` : fixed dataset review response parity with Flask.
- `backend/lost/api/pipeline/PipelineEndpoint.py` : fixed parity issue in project pipelines data fetch.
- `backend/lost/api/filebrowser/FileBrowserEndpoint.py` : fixed the delete endpoint.
- `backend/lost/api/label/LabelEndpoint.py` : fixed responses to `JSONResponse` format similar to Flask.
- `backend/lost/logic/pipeline/service.py` : fixed serialization errors surfaced during pipeline migration testing; re-recorded pipeline, statistics, user and annotasks golden snapshots for resolved error cases.
### Changed
- `dependencies.py` :auth scheme changed to `HTTPBearer` credentials extraction in auth dependencies from `OAuth2PasswordBearer`
- placed the `RouteSpec` in `specs.py` from user_specs.py
- `backend/` : P1.3 cutover — removed all Flask dependencies and imports from live code, FastAPI is now the only server: `entrypoint.sh` no longer starts Flask (uvicorn only), `docker/compose/compose.yaml` simplified (per-namespace Traefik labels replaced), `lostconfig.py` updated.
- `backend/lost/api/auth/OpenidEndpoint.py` : migrated OpenID login/callback/token endpoints to FastAPI, verified with the mocked-IDP test suite.
- `backend/lost/logic/email.py` : untangled from Flask — replaced `from lost.flaskapp import app, mail` with jinja2 + smtplib (not yet tested with a real SMTP server).
- `backend/lost/api/group/GroupEndpoint.py`, `backend/lost/api/label/LabelEndpoint.py`, `backend/lost/api/pipeline/PipelineEndpoint.py` : responses updated to `JSONResponse` format matching Flask.
### Removed
- `backend/` : removed all Flask-dependent code at P1.3 cutover — deleted `lost/app.py`, `lost/flaskapp.py`, `lost/wsgi.py`, `lost/wsgi.ini`, `lost/api/api.py` and dropped Flask deps (`flask`, `flask-cors`, `flask-jwt-extended`, `flask-mail`, `flask-pydantic`, `flask-restx`, `flask-sqlalchemy`, `uwsgi`) from `pyproject.toml`, added `redis`, `itsdangerous`, `pyjwt`.

## [4.0.0-alpha] - 2026-08-18
### Added
- AnnotationTop shows basename of image one views
- `index.css`: Added shake animation for duplicate file rows with red highlight background
- `EditInstruction.jsx` : Added multi-image selection and insertion with `handlePathsSelection` function, images now insert with one empty line between them for better readability.
- `LostFileBrowser.jsx` : Added multiselect support for file browser, single-click selects files (multiselect mode), double-click inserts immediately, and fixed double insertion bug by restricting `OpenFiles` to directories only.
- `ImageBrowserModal.tsx` : Added `onPathsSelected` prop and multiselect mode support, dynamic modal title changes based on selection mode, renders `Insert` button in modal footer beside `Close` button with live selection count.
- `useJoyrideSteps.tsx` : Added joyride step for Insert button with multiselect instructions (Ctrl+Click / Shift+Click).
- `/filebrowser/endpoint.py` : Added `/fb/validate-datasource` endpoint that validates a selected path as an image folder (extension match, capped at 1000) or a dataset file (.csv/.parquet), returning `{valid, reason, isDir}`.
- `file_browser.tsx` : Added `validateDatasource` API function that POSTs to the new validation endpoint.
- `datasourceValidation.ts` : Added `detectDatasourceFamily` to inspect downstream script args (`valid_imgtypes` → imageFolder, `img_path_key` → datasetFile) and determine expected datasource type, plus `parseValidImgtypes` and `parseBoolArg` helpers.
- `DatasourceModal.tsx` : Added datasource validation on path selection with toast feedback and `verified` flag on node, info `CAlert` showing expected data type, and auto-validation of existing path when modal opens.
- `LostFileBrowser.jsx` : Added Max file per selection cap upto 200 files.
- `DatasourceModal.tsx` : Added acceptable file types to be uploaded even for the pipeline in family-1 (those which expect the types .jpg, .jpeg, .png, .bmp)
### Fixed
- `EditInstruction.jsx` : Fixed the instruction_media creation when it doesnt exist.
- `LostFileBrowser.jsx` : Fixed `restrictToPath` boundary check, duplicate shake using composite `name-size` key, and double-click during tour now selects instead of inserting.
- `EditInstruction.jsx` : Fixed joyride `save-step` dispatch on multiselect Insert and consistent `\n\n` image spacing.
- `JoyrideTour.jsx` : Fixed tour not completing on last step by checking out-of-bounds `nextIndex`.
- `RunningPipelines.jsx`, `PipelineView.tsx` : Fixed joyride dispatch events and step checks for correct tour advancement.
- `tourStyles.js` : Removed step 5 from `hideNextInstruction` so Next button is visible during file selection.
- `LostFileBrowser.jsx` : Fixed dropzone to accept drag/drop and click across the entire dashed area.
- `LostFileBrowser.jsx`: added restriction for `allowedExtensions` and rejected-file toast, red flash border.
- `ImageBrowserModal.tsx`, `BaseModal.tsx`: Added box shadow to nested image browser modal for visual separation from parent modal.
- `index.css`: styles for image browser modal box shadow.
- `AnnoTaskTabs.tsx`, `DatasetExportModal.jsx`: Added `mergeExports` mode merging Generate Export and Available Exports into a single "Exports" tab for Annotask exports
- `TabAvailableExports.jsx`: Added configurable `pageSize` prop so in merge view shows 4 rows per page.
- `AnnoTaskModal.tsx`: Added `mergeExports` mode to pipeline view annotask modal so `Generate Export and Available Exports` merge into a single `"Exports"` tab, matching `DatasetExportModal`.
- `anno_task.tsx`: Included `annoTaskId` in `useGetDataexports` query key to prevent stale cached exports from a previously opened annotask flashing when opening a new one.
- `TabUser.tsx`: Fixed `"Selected"` badge not updating after changing user by tracking currentUser in local state.
### Changed
- Reworked display of Instructions
- Updated loads of packages
- `LostFileBrowser.jsx`: Enhanced FileBrowser visibility (flex height collapse with AutoSizer) and uploading state retention (files now persist when adding more instead of being replaced) by replacing dropzone file summary with per-file table (name/size/type columns), added per-file remove buttons and "Clear All" button at top, implemented duplicate file detection with shake animation, auto-scroll to duplicate rows, and info toast notification on duplicate upload selection.
- `LostFileBrowser.jsx`: Modified `OpenFiles` handler to navigate only directories with `restrictToPath` validation, updated `MouseClickFile` to differentiate single/double-click in multiselect mode, non-matching files now hidden when `allowedExtensions` is set (folders still shown), and marked folder-chain entries as `isDir: true` to keep navbar breadcrumb navigation working.
- Shifted all instruction tour step indices by +1 across `stepMaps.js`, `tourNavigationHandler.js`, `tourClickHandler.js`, `tourStyles.js`, `useTourStepManager.js`, `EditInstruction.jsx`, `Instruction.jsx` after inserting Insert button step at index 6.
- `LostFileBrowser.jsx`: Redesigned upload dropzone "browse" inline link, and drag-state visual cues.
- `TabUser.tsx` : Switched notification from `alertSuccess` to use `Notification.showSuccess`.
- `DatasourceModal.tsx` : Done button now is disabled unless validation passes and `allowedExtensions` filter applied to file browser when pipeline expects a dataset file.
- `NodeConfigModal.tsx` : Passes `elements` prop to `DatasourceModal` for downstream script argument inspection.
- `TemplateView.tsx` : Passes `elements` prop to `NodeConfigModal`.
### Removed
- Unused arg onEdit from ViewInstruction

## [3.5.5] - 2026-08-04
### Fixed
- Additional fix for instruction rights, now really viewable by every user

## [3.5.4] - 2026-08-04
### Fixed
- `SiaWrapper.tsx` : added `inFlightCreatesRef` ref that tracks inflight create requests by internal id,to prevent delete request from using stale resolveDbId, cleared stale mappings for new image.
- `Logout.tsx` : Fixed button disabled  `Back to Login` button issue by adding CSpinner to the button until it still is in loading state.realigned Retry button accordingly.
- `legacyHelper.tsx` : Fixed the -ve values saved for height and width on creation of BBox annotations by saving only their absolute values.
- Notifications now viewable by Annotators (previously prevented by missing permissions)
### Changed
- `sia.py` : code reverted backend validation of twoDAnno being None ,to see delete error popup normally.

## [3.5.3] - 2026-07-28
### Fixed
- `db_access.py`: Added DESIGNER role check to `get_alien()` and `may_access_pe()` - designers can now access pipe elements for dataset exports.
- `file_access.py`: Added DESIGNER role check to `get_fs_db()` - designers can now access filesystems for annotask exports. 
- `user/endpoint.py` - Fixed API tokens generation to use `str(user.idx)` to fix JWT validation error

## [3.5.3] - 2026-07-28
### Fixed
- `db_access.py`: Added DESIGNER role check to `get_alien()` and `may_access_pe()` - designers can now access pipe elements for dataset exports.
- `file_access.py`: Added DESIGNER role check to `get_fs_db()` - designers can now access filesystems for annotask exports. 
- `user/endpoint.py` - Fixed API tokens generation to use `str(user.idx)` to fix JWT validation error

## [3.5.2] - 2026-07-09
### Added
### Fixed
- `Logout.tsx` : Fixed button disabled  `Back to Login` button issue by adding CSpinner to the button until it still is in loading state.realigned Retry button accordingly.
- `legacyHelper.tsx` : Fixed the -ve values saved for height and width on creation of BBox annotations by saving only their absolute values.

## [3.5.2] - 2026-07-09
### Added
### Fixed
- `SiaWrapper.tsx`: Fixed SIA `undo/redo` using stale/deleted DB ids — annotation id mapping is now a synchronous ref, and delete/edit always prefer it over the stale externalId from history snapshots.
- `sia.tsx`: Fixed silent drops of create responses during rapid annotation — moved `onSuccess` to hook level so every mutation is processed.
- `dataset_review.tsx`: Same fix as sia.tsx for review/dataset mode.

## [3.5.1] - 2026-07-08
### Added
- Added `staleTime: 0, cacheTime: 0` to useAnnotask in `anno_task.tsx` so it does a fresh fetch each time `selectedAnnotaskId` is set.
### Fixed
- `Datasets.jsx`: Fixed "Export Dataset" button crashing for annotask rows by replacing the misaliased `isLoading` boolean with reactive `selectedAnnotaskId` state and also fixed modal showing hardcoded Test name/description.

## [3.5.0] - 2026-07-01
### Added
- Added `LabelEditorNode.tsx`: Unsaved changes indicator (orange dot) shown on dirty label nodes and in `LabelEditorControls.tsx` onMarkDirty and onMarkClean callback props to track per-node edit state.
- Added `LabelTreeEditor.tsx`: `onDirtyChange` prop to notify parent when any node has unsaved changes.
- Added `BaseModal.tsx`: `onClosePrevented` and `showCloseButton` props and in `LabelTreeTable.jsx` Confirmation dialog when closing the edit modal with unsaved label changes.
- `color-util.ts`: New `generateRandomColor(existingColors)` function that picks a random vivid color while avoiding colors already used by other nodes in the tree.
- `LabelEditorControls.tsx`: Dirty marker (orange dot) now disappears when you revert edits back to the original values. Also blocks saving a label if another label in the same tree already has that name.
- `LabelTreeEditor.tsx`: New labels created by right-clicking a node are now named `New Label` → `New Label (1)` → `New Label (2)` and get a unique random color instead of white.
### Fixed
- Fixed `EditUserModal.jsx`: Stale form data when reopening "Add User" immediately after saving.
- `UsersTable.jsx`: Removed stale `EMPTY_USER` constant, createNewUser now creates a fresh inline object to guarantee useEffect reset in modal
- `parsers.py`: Label color is now correctly saved to the database when creating or updating a label.
- `CreateLabelTree.tsx` : Fixed the label fields clear out when new label is added successfully.
### Changed
- README.md with new docusaurus link for documentation
- sia/endpoint.py: corrected MIME type in thumbnail endpoint to image/jpeg and added missing dbm.close_session() for direction="current"
- db/access.py: corrected anno_task_id/iteration argument order in get_sia_review_prev
- SiaWrapper.tsx: removed unused noImageAvailable state
- ReviewPage.tsx: added missing annoData and refetchReview to useEffect deps
- BaseModal.tsx: added stopPropagation to CCloseButton to prevent double toggle

## [3.4.2] - 2026-07-01
### Fixed
- Fixed dask crashing on initialization (`dask-scheduler` deprecated, -> `dask scheduler`)

## [3.4.1] - 2026-06-25
### Added
- Logout.tsx: added Retry button when logout API fails; isInactivity message no longer overwritten by isError
### Changed
- sia.tsx: updated EditAnnotationResponse.dbId type to number | null to match backend
### Fixed
- Fixed Logout.tsx to clear localStorage immediately and use mutateAsync with local state to correctly handle isLoading under React 19 Strict Mode double-mount
- sia.py: fixed AttributeError crash when deleting an annotation that was never saved to DB (two_d is None)
- Fixed Mia icons moved issue , NewMIAImage.tsx : `iconStyle` added px units to the values

## [3.4.0] - 2026-06-25
### Changed
- OpenId: Update first and last name after login if changed
### Fixed
- OpenId: Fixed error accessing roles on edge cases 

## [3.3.0] - 2026-06-02
### Added
- Added currentImageId prop to SIAImageSearchModal (To know the current image ID to disable the row the user is already on.)
- Added implementation to wrap the disabled button in a <span> that captures the mouse events to show current image tooltip for disabled button.
- Pass imageId from SiaWrapper.tsx where SIAImageSearchModal is rendered.
- Added MIAGalleryModal.tsx: Image gallery modal for MIA with arrow navigation, keyboard left/right support, consistent image dimensions, and a close icon button.
### Fixed
- Notification.js to always render above the lost-sia fullscreen canvas (z-index: 6000) added styles for the same in index.css
- Fixed Image Filter closing issue in ImageFilterButton.tsx and in ImageFilterUi.tsx
- BBOX from polygon calculation fixed
- Fixed Search Annotation appearing in background when in fullscreen during Annotation Review by removing customPopoverStyle zIndex: 7000 in ImageFilterButton.tsx and reducing zIndex for fullscreenStyle in Sia.tsx(lost-sia) to 1040.
- Fixed stale user data in EditUserModal when reopening the modal for a different user immediately after saving (added useEffect to sync internal state with props.user)
- Removed redundant img_path post-processing in export_ds (jobs.py) that was stripping paths back to 2 components after pack_ds, conflicting with the collision-safe remapping
- `annotasks/endpoint.py`: Fix crash on empty labels param and return unannotated images instead of empty list when no labels are selected
- `dataset/endpoint.py`: Guard against None filter param and return unannotated images instead of all images when no labels are selected
- Fixed IntegrityError when deleting pipelines that had annotation exports: PipeGodfather now collects and deletes AnnoTaskExport records before deleting AnnoTask rows, respecting the MySQL foreign key constraint (anno_task_export.anno_task_id → anno_task.idx).
- Fixed AttributeError: 'FileMan' object has no attribute 'rm_mia_crop_path' when deleting pipelines with MIA annotation tasks: replaced the call to the non-existent method with a no-op and a TODO comment until MIA crop path cleanup is implemented.
- Fixed SiaWrapper.tsx: Polygon operations now preserve the label on the result when both inputs share the same label.
- Fixed SQL injection in `access.py` `get_images_without_annotations`: `search_str` is now passed as a bound parameter instead of being interpolated directly into the SQL string.
- Fixed race condition in `SiaWrapper.tsx` `submitAnnotask`: `sindFinishAnnotask` is now deferred via `pendingFinishRef` and called only after the backend has processed the last image's "next" request, including when submitting from the last image (where `annotations === null`).
- Fixed `label.py` color state accumulation: `_reset_import_color_state` is now called at the start of each `import_df` to prevent color assignments from bleeding across multiple imports on the same `LabelTree` instance. Removed unused `_color_cursor` attribute.
- Fixed `label.py` `invalid_colors`: removed unreachable `"None"` entry (check lowercases before comparing, so only `"none"` is needed).
- Removed debug `print(found_images)` statement from `annotasks/endpoint.py` that logged full image lists to stdout on every label-filtered search.
- Fixed `MIAGalleryModal.tsx`: added `onNavigate` and `onClose` to `useEffect` dependency array to prevent stale closure bugs during keyboard navigation.
- Fixed `label.py` `assign_import_color`: color assignment is now keyed by label ID instead of label name, so labels with the same name in different trees get distinct colors.
- Fixed mia backend calls for eventual future usage (TwoDSerialize, non existing get_two_d_anno_by_state replaced with the correct function)
### Changed
- Updated lost-sia package to 3.1.3
- Refactored PersonalStatistics.jsx (due to api rewrite)
- Moved old api from "actions" to new "api" directory
- RangeSlider.tsx to show disabled and enabled styles.
- SiaWrapper.tsx enable next for last image for fixing Task Progress.
- CannyFilterComponent.tsx, ImageFilterComponent.tsx, BilateralFilterComponent.tsx added disabled silder on toggle off and div styles for the same.
- Adapted automatic test for bbox creation
### Removed
- Removed unused api in frontend
- access.py : Added `get_images_without_annotations` method to query images with no labels matching an optional filename filter.
- Cluster.tsx, NewMIAImage.tsx: Refactored MIA modal into a dedicated MIAGalleryModal.tsx component.
- Updated label.py: added improved deterministic fallback color assignment with better perceptual separation

## [3.2.2] - 2026-05-13
### Fixed
- fixed version number shown in UI

## [3.2.1] - 2026-05-11
### Changed
- Updated lost-sia package to 3.1.2

## [3.2.0] - 2026-05-06
### Added
- Nr. of images visible in DatasetTable (now count images in backend when requesting dataset pages)
- Reactivated warnings for failed annotations and other actions
### Changed
- Made all tours of tourguide available everywhere
- Overhaul of Tourguide Table (ordering and marking of relevant tours)
- Inactivity in useInactive hook corrected (minimal performance boost + readability)
- Updated Traefik to v3.6.13
- added user_name to JWT - required param in create_jwt()
### Fixed
- Handled bug, where pressing enter directly after finishing a polygon removed points (visually) and did not safe the given label.
- Refreshtoken no longer triggers errors during annotation
- Added OpenID authentication support
  - disabled by default, configurable using env (see docs for details)
- Fixed `create_jwt` being called twice in `UserTokenRefresh` and `UserLongLivedToken` (double-call bug).
- Fixed log output for traefik container

## [3.1.0] - 2026-03-23
### Added
- Added SIA time travel (undo/redo changes using ctrl + z/y)
- BaseModal now has backdropOption (which can be true, false or 'static'); used 'static' for EditInstruction
- Groups and Roles viewable und "My Profile"
- AnnotationTop component to use for each SIA/MIA
- BaseModal now has "backdrop" option
- Added spinner to CoreDataTable, for when data ist still loading (and gave it isLoading from all of its usages)
- Added InfoText component, to streamline tooltips and texts
- Option overrideDisabledColor added to CoreIconButton
- BaseModal has onShow() option now
- Queries for MIA (replacing redux)
- New values "anno_update_id" and "anno_chunk_id" to annotations
- "Got to first/latest" buttons added to MIA UI
- Loading-spinner when changing SIA images
- Added "inverse" argument to CoreIconButton
- Added "permanent reverse" button to MIA
- Loading feedback when applying filters to SIA images
### Changed
- Updated React to 19.2.1 (major update from v18)
- Switched chonky filebrowser to chonky2 (chonky is not maintained anymore)
- Reworked authentication + inactivity warning
- Rewrote ImageFilterButton (to use CButton + CTooltip)
- Rewrote image Search in SIA Toolbar (additional button, to end the search-mode)
- Reworte useAnnotask() in anno_task_api (kept old implementation as useAnnotaskOld())
- Replaced DataTable component with CoreDataTable
- Reworked Review Image-Search UI (table + buttons)
- Reworked UI of Dataset exports
- Began replacement of old Infobutton component
- Began conversion of .jsx-Files to .tsx-Files
- Used component BaseModal whenever applicable + converted to .tsx
- Rewrote pipeline modals (UI streamline) and changed them to typescript
- Replaced component Loading with CenteredSpinner
- Reworked architecture of MIA components (so that they use queries, not redux)
- Query useGetCurentAnnotask now uses 'currentannotask' instead of 'getcurrentannotask' as queryname
- Converted MIA-Components to .tsx
- Reworked MIA navigation (backend and frontend) with new db-values (path 0.5.0)
- Moved and renamed dataset_review_api, anno_task_api and mia_api to new api directory
- Renamed second "BaseModal" to "PipeElementBaseModal" for more clarity (BaseModal already exists)
- Replaced all async (dispatch) methods with equivalent not interacting with Redux
- Unfinished Annotask/Dataset exports now deletable (to prevent other errors)
- Overhaul of MIA UI regarding inactive images
- Made time frame for authentication reset longer
### Fixed
- Fixed using alternative pagesizes for whole-data CoreDataTable
- Fixed lingering bug when saving/updating userdata (EditUserModal)
- Acutally show intended Icons in filter of "my annotation tasks"
- Fixed border colors of CoreDataTable
- Added missing import of "delete_ds_export" to endpoint.py
- Fix numpy 2.x incompability in inout.py
- No longer showing "undefined" when changing SIA-Images
- Fixed error when creating new nodes
- Reactivated SIA filter menu
- Bilateral filter settings stay saved after closing menu
- Fixed minor chunk_id/update_id errors
### Removed
- Removed WorkingOnMIA, WorkingOnSIA - both replaced by AnnotationTop
- Removed old DataTable component and everything importing from outdated 'react-table'
- Removed unused components NewDataTable, SimpleTable
- Removed now unused components IconButton, Progress, Helpbutton, Loading
- Removed unused "MiaImage.js" (NewMIAImage replaces it for a long time now)
- Removed old MIA-API
- Removed libs/hist.js (was only used in MIA; lost-sia package has own copy of file)
- Deleted unused SiaReviewComponent
- Removed react-redux package and all reducers
- SiaReview and annotask acctions/directory

## [3.0.0] - 2025-12-04
### Breaking Changes
- The LOST docker container is now split into two containers: lost-frontend and lost-backend
- Reworked LOST-SIA + wrappers
### Added
- Added annotation operations (merge, union, difference, intersection)
- Instruction page for annotation tasks
- Wrote db_patch for instruction data
- A tourguide for lost onboarding using Joyride
- Add support for model assisted image annotation, model management UI
- CoreIconButton has more options regarding shape and tooltip-placement
- Component TagLabel to replace semantic-ui's Label
- ImageSearchActive in review, so that one can easily switch between images in the image-search 
- Ask for confirmation when deleting Instructions
- Ask for filling content of Instructions, when creating/editing one
- Added error boundaries around all datatables
- Made tour guide accessible from every page via navigation bar
- Added page-specific tour guides (Dashboard = all tours, Pipeline = pipeline-only, etc.)
- Added default instruction set for new users
- Simplified "view instruction" modal
- Included optional UI improvements (tour guide button color, tooltip for >10 instructions)
- Style guide for frontend development added to documentation
- Added /polygon_operations endpoint with perform_polygon_operations for union, intersection, and difference of polygons, including validations.
- Added Swagger UI documentation for the new polygon operations API.
- Added pytest for polygon operation validation comprehensive test coverage.
- Added bilateral blur filter support: implemented apply_bilateral_blurr with parameter validation, updated image_filters model, and included expected images for test validation.  
- Added comprehensive tests for bilateral blur and multiple filter application scenarios.
- Added /bboxFromPoints endpoint to calculate bounding boxes from point sets.
- Added /polygon_operations endpoint with perform_polygon_operations for union, intersection, and difference of polygons and bounding boxes, including validations.
- Added Swagger UI documentation for the new polygon operations API
- Added pytest coverage for polygon operations including mixed polygon and bbox scenarios
### Changed
- Replaced all usages of reactstrap and semantic-ui with CoreUI components and/or generic solutions 
- moved quick_setup.py into main directory
- Adapted quick setup for new docker compose structure
- Ask for content when creating/editing instructions
- replaced all defaultProps with default values in component-definition (for future compatibility)
- Move table headlines and craete-buttons to new component TableHeader
- Reworked InferenceModelTable (to make it like all the other tables)
- Changed not working colors for sweetalarm to black/grey
- Buttons (CoreIconButton) are now grey (secondary) when disabled
- Reworked TablePagination (and split it into one more component, "PageSizeNavigator")
- Put buttons into general column "Actions" for most datatables
- changed color of standard color 'info'
- load Datatable columns with useMemo (Pipelines, Datastes)
- Updated pipeline description handling in tour guide step(mandatory message)
- Big update of LOST Documentation (now with docusaurus)
- Moved development.md from documentation to new frontend_development
- Changed the polygon operations endpoints to use data instead of coordinates.
### Fixed
- Removed centered spinner of CoreDataTable, when faced with empty data, to not block the rest of the page
- Fixed execution of DBPatcher at wrong place on start up
- Show annotations when choosing current image per image-search in SIA-review (by not reloading the image)
- Fixed instruction selection on anno-pipeline-creation
- Fixed SIA crashing (when doing anything referencing labels)
- Saving instructions no longer leads to a blank page
- CoreIconButton no longer raises warnings when loading for the first time
- Fixed unnecessary polling to `/api/pipeline/0/1` → now only triggered when relevant
- Stopped all active tour guides on logout or session expiration
- Fixed back-button behavior in Step 3 of the SIA pipeline tour guide
- Improved positioning of step dialogs (now waits for rendering)
- Resolved issue with image folder selection during tours
- Re-added rendering of footer for component BaseModal
- Fixed and removed contraint over the input payload point set to use only 4 points as max limit in `/bboxFromPoints`. 
### Removed
- Removed all instances of reactstrap library
- Removed all instances of semantic-ui library
- Removed IconButton2 from components
- Removed unused Config from containers
- Removed unused Iconbutton from globalComponents
- Removed unused BaseModal from globalComponents
- Removed ToolbarTooltip from containers/pipeline/running (replaced with CoreUI functionality)
- Removed unnecessary "close"-button for global instructions

## [2.7.0] - 2025-06-12 
### Added
- Column for dataset/annotask-ID to dataset-tab
- ID-Columns for Users and groups in admin-area
- Node-ID in label-editor
- IDs of Filesystems (Datasources) in UI
- Button in Pipeline-Overview to pause/unpause + delete next to "open pipeline"-button
- DatasetTable shows when Annotasks were created
- Menus for Annotask-exports can (if implemented) remember which tab was opened last
- The above applied for DatasetTable
- Renamed column "Description" to "Task Status" in DatasetTable
- Merged columns "Description" into col "Name" (DatasetTable) (when it comes to DS descriptions)
- Merged columns "Description" into col "Tree Name" (LabelTable)
- Merged columns "Description" into col "Name/Project" (Start Pipeline)
- Added Headers to each Tab seen in the sidebar, like in Pipelines/"Pipeline Templates" (Labels, Datasets, Datasources, Annotation, Admin Area)
- Description for templates in RunningPipelines
- New component "CoreDataTAble" based on what DatasetTable used (for reusing this for all tables)
- Reworked PaginatorBottom completely (see "Changed")
- New general Sweetalert for deletions
- Added argument "color" to SelectFileButton
- Rearranged + recolored Buttons in all tables
- Replaced tables in Annotation-Tab
- Added 2 Pagination-Components (for whole and for partial tableData) + 1 Wrapper for them, to use with CoreDataTable
- Added paged getting of pipeline-data and datasets per API
- Made pipline- and dataset-tables load page by page
- Expanding datasets in dataset-table now ignores limit of elements per page 
- Commented out unused arguments datastoreList + datasetList from DatasetExportModal and AnnoTaskTabs
- Relocated BaseContainer usage for Datasettable
### Changed
- Commented out unused variable "datastoreList" for datasets
- Renamed "Start"-column to "Options" in RunningPipelines
- DatasetTable navigation-bottom made to new component PaginatorBottom
- Buttons now mostly outlined and colored
### Fixed
- IMG-Search: Image-path in review now stays inside of box

## [2.6.0] - 2025-04-17
### Added
- Added col annotask_id to lost anno export file
### Fixed
- Sia is blocking, when clicking on next/ prev, because same image is returned 
  all the time by the backend

## [2.5.1] - 2025-04-02
### Fixed
- Review-Search now looks out for image-labels
- Review-Search now able to find empty images

## [2.5.0] - 2025-04-02 
### Added
- Export "whole" dataset consisting of multiple anno tasks
### Fixed
- SIA scrolling issue
  
## [2.4.2] - 2025-03-28 
### Changed
- Refactor workers logic to remove redux
- Refactor lost config to remove redux
- Remove unused files / clean up code

## [2.4.1] - 2025-03-27
### Fixed
- SIA jumps to image one instead of previous image

### Added
## [2.4.0] - 2025-03-26
### Added
- Download pipeline start definition file via button in pipeline running view
### Changed
- Removed old unused files
- Removed redux from users, groups, pipeline toolbar
- Refactor auth code to remove redux

## [2.3.0] - 2025-03-25
### Changed
- Speed up pipeline processing by preventing to process pipes where state has 
  not changed
  - model.Pipe: Added changed_by_engine, changed_by_element col
### Added
- New db_patcher: enables automatic patching of lost database
### Fixed
- Add Api definiton to the patch and put methods for /sia
- _request_lds: Fixed NaN error when requesting LOSTDatasets again via python api
- Fixed docker-compose to *docker compose* in quick_setup console output
- Release locked pipes on statup


## [2.2.0] - 2025-03-21 
### Changed
- Update 'Start Pipeline' workflow to use `reactflow` and remove redux
- Update `Labels` UI to make it more interactive & also remove redux

## [2.1.0] - 2025-03-07
### Changed
- Update 'Running Pipeline' to use `reactflow`
### Fixed
- Fixed page error when reviewing datasets with labels that have no color set
 
## [2.0.0] - 2025-02-20
### Added
- Install script for installations without docker
- JupyterLab Integration for Administrators
- pyAPI:
  - Allow to request annotations via LOSTDataframes (see #144)
  - Allow to request annotation labels via label_name (see #144) 
  - Allow to add meta information to annotations via pyAPI
  - request_annos: Added ability to deal with ImageAnno objects from database in order to request annos for a copy of the ImageAnno object.
- Configurations for LOST via database
- pyAPI: Allow to add a image comment via api. This comment will be shown in ImgBar in SIA
- ImageAnnos: Added img_actions attribute -> Tracks all annotation actions performed by an annotator   
- SIA: 
  - Added max canvas size mode. Where canvas takes the maximum container size and is not 
  image oriented as before.
  - Added comment support for 2d annotations
  - Added an InfoBox (AnnoStats) that shows the number of annotation per label in an image
    - This box allows also to hide annotations of a specific label
    - See #86, #160 and #161
  - Review
    - Added image search by image name
    - Added option to include/exclude images with specific labels
- MIA:
  - Show labels as tags
  - Allow to zoom into images in an extra modal
- Cronjob that removes annotations that are not assigned to any image
- ExamplePipes:
  - restructured whole lost out of the box pipeline project
- Dashboard:
  - Personal statistics for annotator and designer roles
- Statistics:
  - Designer statistics for designers - includes all annotation activities of the users of the designer's pipelines
- Datasources:
  - Allow to connect to external filesystems (azure blob storage, s3 bucket, ssh / sftp)
  - Allow to upload and delete files via GUI
  - Allow to create directories via GUI
- PipelineStart:
  - Allow to specify annotation options for SIA and MIA Annotation Tasks
- PipelineRunning:
  - Allow to adapt annotation options for SIA and MIA Annotation Tasks
- PipeProject:
  - Allow to import, update and export pipe projects via UI
- LabelTrees:
  - Allow to import and export label trees via UI
- VisibilityLevels and Roles:
  - Added Admin role + Admin Area 
  - Added global and user specific visibility levels
    - Global datasources and label trees
    - User (Designer) - specific datasources and label trees
- LDAP 
  - Allow to connect to external ldap servers in order to authenticate with external users
- AnnotationTask
  - Allow to generate multiple exports with given presets at any time
- Pipeline import:
  - Import pipelines via git/github or zipfile
- Pipeline export:
  - Export lost pipelines to zip file
- Extendend Logging:
  - Added option for using graylog as central logging platform (Linux support only !)
- Export Dataset parquet endpoint
### Changed
- Use fsspec for filesystem abstraction
  * SIA: Do not send any image urls to frontend
  * MIA
    * Do not send any image urls to frontend
    * If a mia task is annoBased, crop annos on the fly (do not store anno crops in filesystem)
  * fileMan: Use fsspec instead of os for filesystm operations
- Replaced `react-notifications` with `sweetalert2` everywhere for consistency
- SiaReview: 
  * Trigger notification if annotations have been changed but not saved when navigation to another image
- Updated frontend to Core-UI-3
- Use Dask as scheduler instead of clelery
- Replace Anaconda package manager with mamba
- LOST standard export format
  - Added anno_style and anno_format
  - Removed unused columns from dataframe
  - Export anno_data to lists instead of dicts
  - Changed dot column name style to underscore style
- SIA:
  - Save changed and created annotations instantly to backend
- AnnoTask List:
  - Use pagination
- MIA:
  - Allow to zoom images up to 1920px height
- Labels
  - Use React Flow for the display of the Labels because it is more up to date than react-graph-vis which is removed
- Install lost-sia as external package instead of using internal version
- Label Trees are now rendered using React Flow
- vite is now used instead of react-scripts for building
- bun is now used instead of npm
- switched from mambaforge to miniforge
- Apply code reformatting using .prettierrc on all files
- Change lots of api endpoints so they are more RESTful mainly:
  - Annotasks,Mia,Sia
  - Moved some endpoints from sia to pipeline
  - Added Doc Strings to all apis
  - Used correct html Methods for the varios api calls
  - datasets and file access was not changed at all
- Replaced `react-notifications` with `sweetalert2` everywhere for consistency
### Fixed
- Data Export Webservices: Fixed Permissions
- Load img in dataset review: Admins are always allowed to review dataset from now on
- PipeEngine bug: Created wrong pipe graph, when first element in pe list was 
  not first element in pipeline graph
- Fixed raw sql in access to be compatible with postgresql
- Fixed copy bug in import script -> Copied to wrong location, when path had tailing '/'
- PipeStart: Empty labels in annotask not possible anymore
- SIA: 
  - Endless image loading bug
  - Filter Bug -> Do not copy annotations from previous image when filter is active!
- Mia anno_based feature + Mia request again
- EditPipeline: Fixed leaking user information to unprivileged users
- close dask client in webservice endpoints to prevent memory leaks
- request_lds_annos -> Also take care of img_is_junk info when requesting annos again
- Fix build scripts for the production version so they work again
- Fix CSS for Sia and size of Containers so the UI looks correct
- Labels Page Edit function was not working because of rerender loop this is fixed now
### Removed
- removed lost-cv images. This is now integrated into the lost image 
- pyAPI: 
  - request_bbox_annos since it is a special case of request_annos
  - request_image_anno since it is a special case of request_annos
  - add_anno since it has not been used until now
- lost-sia was moved to a own repository

## [1.5.0] - unreleased
### Added
- Added user and password to amqp url if set in .env file (see https://github.com/l3p-cv/lost/issues/133)

## [1.4.2] - 2021-03-12
### Changed 
- ImgBlacklist: 
  * Do not log every blacklist load
  * Warn for other argument types than lists in blacklist add method
  * Return always lists in get_whitelist method
### Fixed
- Version in lost backend init

## [1.4.1] - 2021-03-10
### Fixed
- KeyError while trying to remove script from worker
- Try to fix readthedocs requirements

## [1.4.0] - 2021-02-25
### Added
- SIA:
  * Added maxAnnos to canvasConfig. This allows to define a maximum number of annotations that are allowed per image.
- Pipeline View:
  * Added **Force Annotation Release**-button in running pipeline view for annotation tasks in order to manually release annotations that are locked for inactive users  (fixes https://github.com/l3p-cv/lost/issues/120)
### Changed 
- to_dict()/to_df() method for annotation export -> use annotator.user_name for annotator entry in dict/dataframe
### Fixed
- db.access -> Use with_for_update method when locking images for an annotator in SIA tasks to prevent assignment of same image to multiple annotators 

## [1.3.1] - 2020-12-15
### Change
- Refactor User Management frontend with using reactstrap
- Logmodal update only scroll position if the the scroll position is at the bottom of the textarea
- frontend/src/lost_settings.js -> Automatically determine production or development mode from environment variable
- Moved packages from frontend/src/components/pipeline/package.json to  frontend/src/package.json
### Fixed
- Pipeline throws error when the user pressed ctrl key

## [1.3.0] - 2020-12-11
### Added
- SIA:
  * Frontend annotation time measurement: Annotation time is now measured in frontend, based on user events. For each annotation, user interaction time is measured. 
  * Delete last node of polygon/ line when hitting delete key in create mode (see https://github.com/l3p-cv/lost/issues/102)
  * Added copy & paste for annotations (see https://github.com/l3p-cv/lost/issues/82)
  * Added Sia image filters -> Image can now be *rotated* and *histogram equalization* can be applied for dark images
  * Use *j*-Key as shortcut for junk images
- BaseImage: Installed opencv + dependencies
### Fixed
- SIA:
  * Do not lose polygon annotation when hitting enter in create mode
  * Do not allow to draw a polygon consisting of two points (see https://github.com/l3p-cv/lost/issues/101)
  * Do not collapse line with two points, when confirming with enter  
- Pipeline import:
  * Script parsing fails when list/dictionary literals are not valid JSON (see https://github.com/l3p-cv/lost/issues/97)

## [1.2.2] - 2020-10-08
### Fixed
- Updated conda in order to get lost-cv container running

## [1.2.1] - 2020-10-03
### Fixed
- AnnotationTask deadlock (see https://github.com/l3p-cv/lost/issues/27)
  * A background job was implemented that will release all annotations that have been locked for a specific user for longer than the timespan of *SESSION_TIMEOUT* (defined in .env file). This job is called on a regular basis in the frequency defined by *SESSION_TIMEOUT*.
- Defining *SESSION_TIMEOUT* in .env file leads to exception. 

## [1.3.0-alpha4] - 2020-07-28
### Fixed
- Sorting Running Pipeline and Start Pipeline by Date does not worked correctly
### Added
- DB User: Added api_token column + patch
- Designer can update Arguments in Running Pipeline in Script Nodes
### Change
- Implement Worker Live Log
- Don't report anno_task's current iteration annotations

## [1.3.0-alpha3] - 2020-07-01
### Fixed
- Report webservices: filter options

## [1.3.0-alpha2] - 2020-07-01
### Fixed
- Report webservices: order by pipe element id

## [1.3.0-alpha1] - 2020-06-30 
### Added
- Report webservices for annotation tasks - get annotations per label and annotations per day statistics
- Token webservice for user - get a valid api token

## [1.2.0] - 2020-06-28
### Added
- SIAReview:
  * Review tool for annotation tasks in designer interfaces
  * Allows to view and adjust annotations for SIA and MIA tasks
  * Allows also to filter annotations by iteration 
- Docs: Description of Utf-8 char encoding fix (see https://github.com/l3p-cv/lost/pull/72)
### Changed
- Live logs: Show logs live in pipeline frontend when clicking on logs (see https://github.com/l3p-cv/lost/pull/84)
- Allow html tags inside task instructions and label descriptions (see https://github.com/l3p-cv/lost/pull/78)

## [1.1.4] -  2020-06-08
### Fixed
- Updated nodejs version in oder to get ci running

## [1.1.3] - 2020-06-05
### Added
- SIA: 
  * Added next/ prev image shortcut via ArrowLeft/ArrowRight keys (see https://github.com/l3p-cv/lost/issues/67)
  * Added camera move on wasd keys
### Changed
- SIA: Show annotation nodes in foreground and label above annotation to prevent that nodes are not accessible by the annotator (see https://github.com/l3p-cv/lost/issues/74)


## [1.1.2] - 2020-05-26
### Fixed
-  PyAPI: get_label_tree method did not return any label tree 


## [1.0.1] - 2020-05-26
### Fixed
-  PyAPI: get_label_tree method did not return any label tree 


## [1.1.1] - 2020-05-15
### Added 
- Docs: Migration guide -> How to migrate from 0.0.6 to 1.1.0 (see https://github.com/l3p-cv/lost/pull/71)
- Reduction of docker images size (see https://github.com/l3p-cv/lost/pull/68)
- Use docker-compose for gpu worker (see https://github.com/l3p-cv/lost/pull/65)

## [1.1.0] - 2020-04-06
### Changed
- Usermanagement: Integrated usermanagement refactoring (see also https://github.com/l3p-cv/lost/pull/47)
- SIA:
  * Always reset annotation mode to *view* when getAnnoBackendFormat is called
  * Delete annotation in sia canvas correctly, when they are moved out of the image.
  * Prevent user from moving image out of canvas
  * Confirm label in LabelInput by click on the respective label
  * Configure name of the default Label by a prop 
  * Provide method to reset canvas zoom
  * It is now possible to define custom label colors via canvas *possibleLabels* props 

### Fixed
- SIA: Fixed all annotations lost bug. (see also https://github.com/l3p-cv/lost/issues/51)
  * When a new annotation was created and deleted before a backend update was performed, SIA sent this annotation to backend for an db update
  * The backend then tried to update a db record that did not exists which caused an exception.
  * The result was that all annotation where lost 
- SIA: Fixed crash on changing image when label input is active.
- SIA Fixed jumping camera when zooming into the image
- SIA Fixed LabelInput on wrong position when image was zoomed

## [1.0.0] - 2019-10-17
### Added
- SIA: Delete annotation by hitting Backspace
- Example pipeline for multi label support in SIA
### Fixed 
- SIA: 
  * Close label input field also when clicking on a annotation
  * Autoscale font size in AnnoBar

## [1.0.0-alpha.4] - 2019-10-07
### Added
- MIA: Frontend undo button
### Changed
- Heavy frontend cleanup
### Fixed
- MIA: Allow to assign label by mouse click in dropdown also if underlaying image is excluded

## [1.0.0-alpha.3] - 2019-10-05
### Fixed
- anno_helper.divide_into_patches: output of shifted bbox coordinates.
- blacklist: fixed behaviour of get_whitelist method. Do not put images automatically on blacklist.


## [1.0.0-alpha.2] - 2019-10-04
### Added
- SIA: Added button to delete all 2D annos
### Fixed
- Update AnnoTask progress bar on sia update events
- adapted imageai package installation for gpu container


## [1.0.0-alpha.1] - 2019-10-04
### Added
- Blacklist class for image blacklisting
- Added anno helper & vis to docs
### Changed
- Removed LifeSign from Logger
### Removed
- LifeSign from logging
- frontend cleanup: removed old tools (sia/pipeline)
### Fixed
- fixed destroyed conda env in lost-cv-gpu container

## [1.0.0-alpha.0] - 2019-10-01
### Added
- SIA: New features 
  * Fullscreen mode
  * New GUI design in order to enlarge the image canvas
  * Assignment of image labels for captioning
  * Multi label support -> Assignment of multiple labels per annotation or image
  * Full redo/ undo support
  * Introduced info boxes to show additional information
  * An annotator may mark an image as Junk if it should not be considered for annotation
  * A minimum area for annotations can be defined.
- Database: 
  * Added description field to ImageAnno and TwoDAnno. This can be a description that can be added by an annotator or algorithm und was added for future features.
  * Added new table(track) for track annotation, to prepare the database for the ISA (Image Sequence Annoation) tool.
### Changed
- SIA: Complete rewrite in react.
  * Config of SIA in pipeline definition files.
- Database:
  * In ImageAnno changed track_n -> track_id
### Deprecated
- 
### Removed
- SIA: In pipeline definition files config -> actions -> edit. It is not longer possible to allow/ deny actions when editing an annotation, since it was a feature that nobody used.
### Fixed
- Cron: Set AnnoTask to finished if there no annotations in the current iteration
### Security
- 


## [0.0.7] - 2019-10-01
### Added
- Docs: Added description of @KonradAdamczyk on how to install LOST from a backup
### Fixed
- LOST notification system: @KonradAdamczyk fixed missing lost_url


## [0.0.6] - 2019-09-19
### Added
- GPU Worker lost-cv-gpu now contains the scikit-learn library
### Fixed
- Annotation context can now also be added to monochrome images  
- Fixed typos in pipeline gui


## [0.0.5] - 2019-06-26
### Fixed
- Fixed import of script ENV variables that have been commented out (see commit 72fddfa)
- Fixed offline availability since frontend was loading fonts from web
## [0.0.4] - 2019-05-24
### Fixed
- allow pipelines to be started by users other than admin (groups/user id mix-up)


## [0.0.3] - 2019-05-17
### Changed
- allow arbitrary ports for api access through lost frontend


## [0.0.2] - 2019-04-11
### Added
- Check if pipeline definition files match specification before import or update.
- Allow custom nginx configuration.
### Changed
- allow assigning annotasks to all users and groups in system (see issue #19)
### Fixed
- change label of predicted annotations in sia (see issue #23).
- prevent users from deleting themselves.
- prevent users from deleting their default group, which will prevent pipelines from starting.
- go to last image in sia: not one image too far anymore (see issue #31).
- removed redundant data for sia annotations (see issue #29)
### Security
- added jwt blacklist


## [0.0.1] - 2019-04-08
### Added
- Adjust loop iterations when starting a pipeline
### Changed
- prevent admin user from removing its own designer role
### Fixed
- update_pipe_project.py bug: update of wrong script (see issue #21)
- logout bug: clean redux store and reset axios auth header (see issue #18)
