import { CSSProperties, useCallback, useEffect, useRef, useState } from 'react'
import type {
  SiaApi,
  EditAnnotationData,
  ImageLabelData,
  ImageSwitchData,
  SiaResponse,
  ImageEditData,
} from '../../../api/sia'
import { useAnnotask } from '../../../api/anno_task'
import { useGetSiaImage, useFinishAnnotask, useGetSiaImageList} from '../../../api/sia'
import { useGetReviewImageList } from '../../../api/dataset/dataset_review'
import polygonOperationApi from '../../../api/polygon_operation'

import type {
  ExternalAnnotation,
  Point,
  PolygonOperationResult,
  SIANotification,
  TimeTravelChanges,
  ToolCoordinates,
} from 'lost-sia'
import { Sia } from 'lost-sia'
import { useNavigate } from 'react-router-dom'
import { CAlert, CButtonGroup, CCol, CSpinner } from '@coreui/react'
// import {
//     INFERENCE_MODEL_TYPE,
//     useTritonInference,
// } from '../../../actions/inference-model/model-api'
import {
  showDecision,
  showError,
  showInfo,
  showSuccess,
  showWarning,
} from '../../../components/Notification'
import NavigationButtons from './NavigationButtons'
import {
  Annotation,
  AnnotationStatus,
  AnnotationTool,
  NotificationType,
} from 'lost-sia/models'

import legacyHelper, {
  LegacyAnnotation,
  LegacyAnnotationResponse,
  LegacyBboxData,
} from './legacyHelper'
import ImageFilterButton from './ImageFilterButton'
import { ImageFilter, SiaImageRequest } from '../../../types/SiaTypes'
import PolygonEditButtons from './PolygonEditButtons'
import PolygonEditMode from '../../../models/PolygonEditMode'
import SIAImageSearchModal, {
  ImageSearchResult,
} from '../../Datasets/SIAImageSearchModal'
import { faMagnifyingGlassMinus, faRotateRight, faSearch } from '@fortawesome/free-solid-svg-icons'
import { TimeUtils } from 'lost-sia/utils'
import imageSearch, { FirstLastResult } from './imageSearch'
import CoreIconButton from '../../../components/CoreIconButton'

type SiaWrapperProps = {
  annoData: SiaResponse | undefined
  datasetId?: number
  annoTaskId: number
  isDatasetMode?: boolean
  isImageSearchEnabled?: boolean
  siaApi: SiaApi
  isReview: boolean
  onSetAnnotationRequestData: (changeRequest: ImageSwitchData) => void
  onImageSearchModeChanged?: (
    isActive: boolean,
    filteredImageIds: number[],
  ) => void
  lockedImgCount?: number
  onRefresh?: () => Promise<void>
  onAnnoDataChanged?: () => void
  isSingleImageReview?: boolean
  extraToolbarButtons?: React.ReactNode
}

// type SamBBox = {
//     x: number
//     y: number
//     width: number
//     height: number
//     xMinNorm?: number
//     yMinNorm?: number
//     xMaxNorm?: number
//     yMaxNorm?: number
// }

// type SamPoint = {
//     x: number
//     y: number
//     type: any
//     normX: number
//     normY: number
// }

const SiaWrapper = ({
  annoData,
  datasetId,
  annoTaskId,
  isDatasetMode = false,
  isImageSearchEnabled = false,
  siaApi,
  isReview = false,
  onSetAnnotationRequestData,
  onImageSearchModeChanged,
  lockedImgCount = 0,
  onRefresh,
  onAnnoDataChanged,
  isSingleImageReview = false,
  extraToolbarButtons = null,
}: SiaWrapperProps) => {
  const navigate = useNavigate()

  // const [samPoints, setSamPoints] = useState<SamPoint[]>([])
  // const [samBBox, setSamBBox] = useState<SamBBox | undefined>()

  const [isSiaLoading, setIsSiaLoading] = useState<boolean>(true)

  const [isRefreshing, setIsRefreshing] = useState<boolean>(false)
  const [polygonEditMode, setPolygonEditMode] = useState<PolygonEditMode>(
    PolygonEditMode.NONE,
  )

  // fetch the annotask configuration (annotation mode only — review and dataset
  // contexts must not gain a minArea floor)
  const { data: annotaskConfig } = useAnnotask(
    !isReview && !isDatasetMode ? annoTaskId : undefined,
  )
  const siaConfiguration = annotaskConfig?.configuration
  const minimalArea = Number(siaConfiguration?.annos?.minArea) || 0

  const allowedTools = {
    point: siaConfiguration?.tools?.point !== false,
    line: siaConfiguration?.tools?.line !== false,
    polygon: siaConfiguration?.tools?.polygon !== false,
    bbox: siaConfiguration?.tools?.bbox !== false,
    junk: siaConfiguration?.tools?.junk !== false,
    imageLabel: siaConfiguration?.img?.actions?.label !== false,
  }
  const annotationSettings = {
    minimalArea,
    canCreate: siaConfiguration?.annos?.actions?.draw !== false,
    canEdit: siaConfiguration?.annos?.actions?.edit !== false,
    canLabel: siaConfiguration?.annos?.actions?.label !== false,
    canHaveMultipleLabels: siaConfiguration?.annos?.multilabels === true,
  }

  const defaultAnnotationTool =
    allowedTools.point ? AnnotationTool.Point
    : allowedTools.bbox ? AnnotationTool.BBox
    : allowedTools.polygon ? AnnotationTool.Polygon
    : allowedTools.line ? AnnotationTool.Line
    : AnnotationTool.Point

  // image search state
  const [isImageSearchActive, setIsImageSearchActive] = useState(false)
  const [isImgSearchModalVisible, setIsImgSearchModalVisible] = useState(false)
  const [filteredImageIds, setFilteredImageIds] = useState<ImageSearchResult[]>([])

  const [polygonOperationResult, setPolygonOperationResult] = useState<
    PolygonOperationResult | undefined
  >()

  const [defaultLabelId, setDefaultLabelId] = useState<number>()

  // measure time spent on image
  const [imageLoadedTimestamp, setImageLoadedTimestamp] = useState<number>(
    performance.now(),
  )

  // save the selected annotation for polygon edit events
  // THIS IS A SHADOW COPY THAT IS NOT USED FROM INSIDE SIA
  const [currentlySelectedAnnotation, setCurrentlySelectedAnnotation] = useState<
    Annotation | undefined
  >()

  // const { mutate: inferAnnotations, isLoading: isInferenceLoading } =
  //     useTritonInference()

  // only the initial annotations (the ones we got from the server) are stored in this component
  // the modified annotations are stored inside SIA and handed to us using events
  const [initialAnnotations, setInitialAnnotations] = useState<
    ExternalAnnotation[] | undefined
  >()

  // Annotations that are just created in SIA have never been stored in the backend and therefore don't have an externalId yet.
  // To identify them later on, we store a mapping between the external and SIAs internal id for freshly created annos.
  // This MUST be a ref (not state) so that handleCreateAnnotationSuccess and handleTimeTravel always read/write the same mapping without being re-rendered.
  const annotationIdMappingRef = useRef<Record<number, number>>({})

  // Edits that arrived before the server returned a DB id for a freshly created annotation.
  // Keyed by SIA internalId. Flushed once the createAnnotation response arrives and the mapping is populated.
  const pendingEditsRef = useRef<Record<number, EditAnnotationData>>({})

  // Deletes that arrived before the server returned a DB id for a freshly created annotation.
  // Keyed by SIA internalId. Flushed once the createAnnotation response arrives and the mapping is populated.
  const pendingDeletesRef = useRef<Record<number, EditAnnotationData>>({})

  // Tracks in-flight create requests by internalId.
  // Prevents resolveDbId from returning stale DB IDs during rapid undo/redo cycles.
  const inFlightCreatesRef = useRef<Set<number>>(new Set())

  // Set to true when the user submits the annotask. The finish call is deferred
  // until annoData updates, ensuring the last image's labeled state is committed
  // before the finish request is sent.
  const pendingFinishRef = useRef<boolean>(false)

  // Label to apply to the polygon created by a polygon operation (merge/intersect/difference).
  // Set in calculatePolygonOperation, cleared in handlePolygonOperationResponse.
  // undefined means no polygon operation is pending (normal annotation creation).
  const pendingPolygonLabelIds = useRef<number[] | undefined>(undefined)
  // Set while a polygon operation result is applied. The freshly created result
  // annotation is auto-selected by lost-sia BEFORE onAnnoCreationFinished resets the
  // edit mode — that programmatic selection would re-enter handleSelectAnnotation as
  // a "second operand" and fire a redundant second polygonOperations request.
  // Consumed by handleSelectAnnotation, cleared by resetPolygonOperationState.
  const isApplyingPolygonOperationResultRef = useRef<boolean>(false)

  // image id in filesystem
  const [appliedImageFilters, setAppliedImageFilters] = useState<ImageFilter[]>([])
  const [imageId, setImageId] = useState<number>(-1)
  const imageRequestData: SiaImageRequest = {
    imageId,
    appliedFilters: appliedImageFilters,
  }

  // image search navigation is only active while the current image is part of the
  // filtered results. Navigating outside the filter (e.g. via the image sidebar)
  // falls back to normal navigation instead of breaking SIA.
  const isImageSearchActiveForCurrentImage =
    isImageSearchActive &&
    filteredImageIds.some(
      (result: ImageSearchResult) => result.imageId === imageId,
    )

  // inform the parent about the image search state (e.g. to restrict the image
  // sidebar to the filtered images while the search is active)
  useEffect(() => {
    if (onImageSearchModeChanged === undefined) return

    const isActive = isImageSearchActive && filteredImageIds.length > 0
    onImageSearchModeChanged(
      isActive,
      filteredImageIds.map((result: ImageSearchResult) => result.imageId),
    )
  }, [isImageSearchActive, filteredImageIds])

  const { data: possibleLabels } = siaApi.useGetPossibleLabels(annoTaskId)

  // keep the previous labels mounted while the next annotask's labels load — the
  // lost-sia Canvas renders its LabelInput unconditionally and crashes on undefined
  const previousPossibleLabelsRef = useRef<typeof possibleLabels>(undefined)
  if (possibleLabels !== undefined) previousPossibleLabelsRef.current = possibleLabels
  const displayPossibleLabels = possibleLabels ?? previousPossibleLabelsRef.current

  // request will automatically refetch when its state (parameter) changes
  const { data: imageBlobRequest, isLoading: imageIsLoading } =
    useGetSiaImage(imageRequestData)

  const { data: siaImageList } = useGetSiaImageList(
    !isReview && !isDatasetMode,
    imageId > 0 ? imageId : undefined,
  )
  const { data: reviewImageList } = useGetReviewImageList(
    isReview && annoTaskId > 0 ? annoTaskId : undefined,
  )
  const [imageBlob, setImageBlob] = useState<string | undefined>()


  const [isImageSearchButtonTooltipOpen, setIsImageSearchButtonTooltipOpen] =
    useState<boolean>()

  // move this to an external state to be able to unload the image
  // changing the image does also reinitialize SIA
  // do this only when possible labels are fetched
  useEffect(() => {
    if (possibleLabels === undefined || imageBlobRequest === undefined) return

    if (typeof imageBlobRequest !== 'string' && imageBlobRequest.error !== undefined) {
      return handleNotification({
        title: 'Image filter error',
        message: imageBlobRequest.error,
        type: NotificationType.ERROR,
      })
    }

    setImageBlob(imageBlobRequest)
    setIsSiaLoading(false)
  }, [imageBlobRequest, possibleLabels])

  // Stable ref wrapper so the hook-level onSuccess always calls the latest version of
  // handleCreateAnnotationSuccess without needing to recreate the hook on every render.
  const handleCreateAnnotationSuccessRef = useRef<
    (response: { tempId: string; dbId: number | null; newStatus: string }) => void
  >(() => {})

  const onAnnoDataChangedRef = useRef<(() => void) | undefined>(undefined)
    onAnnoDataChangedRef.current = onAnnoDataChanged

    // @TODO check if request worked
  // Hook-level onSuccess fires for every mutation — call-site onSuccess only fires for the last in React Query v3.
  const { mutate: sendCreateAnnotation } =
    siaApi.useCreateAnnotation({
      onSuccess: (response) => handleCreateAnnotationSuccessRef.current(response),
    })
  const { data: editAnnotationResponse, mutate: sendEditAnnotation } =
    siaApi.useEditAnnotation()

  const { data: deleteAnnotationResponse, mutate: sendDeleteAnnotation } =
    siaApi.useDeleteAnnotation()
  const { data: updateImageLabelResponse, mutate: sendUpdateImageLabel } =
    siaApi.useUpdateImageLabel()
  const { data: imageJunkResponse, mutate: sendJunkImage } = siaApi.useImageJunk()

  const { data: finishAnnotaskResponse, mutate: sindFinishAnnotask } = useFinishAnnotask()

  const { data: polygonDiffReponse, mutate: diffPolygons } =
    polygonOperationApi.usePolygonDifference()
  const { data: polygonIntersectionReponse, mutate: intersectPolygons } =
    polygonOperationApi.usePolygonIntersection()
  const { data: polygonUnionReponse, mutate: mergePolygons } =
    polygonOperationApi.usePolygonUnion()
  const { data: bboxCreationResponse, mutate: createBBox } =
    polygonOperationApi.useBBoxCreation()

  useEffect(() => {
    // react query throws a state update with undefined right before the actual data is set when the query cache is disabled
    if (annoData?.image === undefined || annoData?.annotations === undefined) return

    // backend returns "nothing available" on last image — annotations can contain null items
    // Still need to check pendingFinishRef here: this is the terminal response when the
    // user submits from the last image, so we must fire sindFinishAnnotask before returning.
    if (!annoData.image?.id) {
      setImageBlob(undefined)
      if (pendingFinishRef.current) {
        pendingFinishRef.current = false
        sindFinishAnnotask()
      }
      return
    }

    // @TODO use the old api style (annos separated by type) for now, but convert it here to the new style
    const annotationsByType: LegacyAnnotationResponse = annoData.annotations
    const collectedAnnoData = Object.entries(annotationsByType).flatMap(
      ([type, items]: [string, LegacyAnnotation[]]) =>
        items?.map((annotation) =>
          legacyHelper.convertAnnoToNewFormat(annotation, type),
        ) ?? [],
    )

    setInitialAnnotations(collectedAnnoData)

    const newImageId = annoData.image.id

    // Only clear and re-fetch when the image actually changed — same id means nothing to reload.
    if (newImageId !== imageId) {
      setImageBlob(undefined)
      setImageId(newImageId)
      // canvas shows its OWN loading state — the wrapper-level spinner overlay is
      // covered by the fullscreen canvas (position: fixed), so in-canvas feedback is required
      setIsSiaLoading(true)
      // Clear stale mappings and pending ops for new image
      annotationIdMappingRef.current = {}
      pendingEditsRef.current = {}
      pendingDeletesRef.current = {}
      inFlightCreatesRef.current = new Set()
    }

    // If submitAnnotask triggered a "next" request to commit the last image's labeled
    // state, fire the finish call now that the backend has processed that request.
    if (pendingFinishRef.current) {
      pendingFinishRef.current = false
      sindFinishAnnotask()
    }
  }, [annoData])

  // Fires for every completed create — hook-level onSuccess  unlike call-site onSuccess in React Query v3.
  handleCreateAnnotationSuccessRef.current = (response: {
    tempId: string
    dbId: number | null
    newStatus: string
  }) => {
    if (!response) return

    // tempId is "new-${internalId}" — strip the prefix to get the SIA internalId
    const siaInternalAnnoId = parseInt(response.tempId.replace('new-', ''))

    // Guard: non-standard tempId means we can't correlate to pending ops.
    if (isNaN(siaInternalAnnoId)) return

    // Guard: null dbId means the server failed to create the annotation. Don't flush pending ops, but do keep the mapping so future edits/deletes can still be correlated to this failed create.
    if (response.dbId === null) {
      inFlightCreatesRef.current.delete(siaInternalAnnoId)
      return
    }

    // Write to ref immediately — visible to handleTimeTravel before React re-renders.
    annotationIdMappingRef.current[siaInternalAnnoId] = response.dbId
    inFlightCreatesRef.current.delete(siaInternalAnnoId)
    onAnnoDataChangedRef.current?.()

    // Pending delete supersedes pending edit — flush it with the now-known DB id.
    const pendingDelete = pendingDeletesRef.current[siaInternalAnnoId]
    if (pendingDelete !== undefined) {
      sendDeleteAnnotation({
        ...pendingDelete,
        annotation: {
          ...pendingDelete.annotation,
          id: `${response.dbId}`,
        },
      })
      delete pendingDeletesRef.current[siaInternalAnnoId]
      delete pendingEditsRef.current[siaInternalAnnoId]
      return
    }

    // flush any edit that arrived before the server responded with the DB id
    const pendingEdit = pendingEditsRef.current[siaInternalAnnoId]
    if (pendingEdit !== undefined) {
      sendEditAnnotation({
        ...pendingEdit,
        annotation: {
          ...pendingEdit.annotation,
          id: `${response.dbId}`,
        },
      })
      delete pendingEditsRef.current[siaInternalAnnoId]
    }
  }

  const handleResponse = useCallback((response: object | string): boolean => {
    if (response !== 'error') return true

    handleNotification({
      title: 'Anno save failed',
      message: 'Error while saving annotation.',
      type: NotificationType.ERROR,
    })

    return false
  }, [])

  useEffect(() => {
    if (editAnnotationResponse === undefined || editAnnotationResponse === null) return

    if (handleResponse(editAnnotationResponse)) {
      onAnnoDataChangedRef.current?.()
    }
  }, [editAnnotationResponse, handleResponse])

  useEffect(() => {
    if (deleteAnnotationResponse === undefined || deleteAnnotationResponse === null)
      return

    if (handleResponse(deleteAnnotationResponse)) {
      onAnnoDataChangedRef.current?.()
    }
  }, [deleteAnnotationResponse, handleResponse])

  useEffect(() => {
    if (imageJunkResponse === undefined) return

    if (handleResponse(imageJunkResponse)){
      onAnnoDataChangedRef.current?.()
    }
  }, [imageJunkResponse, handleResponse])

  useEffect(() => {
    if (
      updateImageLabelResponse === undefined ||
      updateImageLabelResponse === null
    )
      return
    if (updateImageLabelResponse === 'success') {
      onAnnoDataChangedRef.current?.()
      return
    }
    handleNotification({
      title: 'Error updating image label',
      message: 'Error updating image label',
      type: NotificationType.ERROR,
    })
  }, [updateImageLabelResponse])

  useEffect(() => {
    if (finishAnnotaskResponse === undefined) return

    if (handleResponse(finishAnnotaskResponse)) navigate('/annotation')
  }, [finishAnnotaskResponse, handleResponse, navigate])

  useEffect(() => {
    // don't enable the image search button tooltip directly - other items like the label button moves it aftewards and the tooltip gets displaced...

    if (isImageSearchActive && imageBlob) setIsImageSearchButtonTooltipOpen(true)
  }, [isImageSearchActive, imageBlob])


  const resetPolygonOperationState = useCallback(() => {
     setIsSiaLoading(false)
    setPolygonEditMode(PolygonEditMode.NONE)
    setCurrentlySelectedAnnotation(undefined)
    pendingPolygonLabelIds.current = undefined
    isApplyingPolygonOperationResultRef.current = false
  }, [])

  const calculatePolygonOperation = (
    firstAnnotation: Annotation,
    secondAnnotation: Annotation,
  ) => {
    const possibleAnnotationTypes = [AnnotationTool.Polygon, AnnotationTool.BBox]

    // check if both annotations are polygons
    if (
      !possibleAnnotationTypes.includes(firstAnnotation.type) ||
      !possibleAnnotationTypes.includes(secondAnnotation.type)
    ) {
      // there's an imposter - abort mission
      setPolygonEditMode(PolygonEditMode.NONE)

      handleNotification({
        title: 'Invalid selection',
        message: 'Merge can only be done with annotations containing an area',
        type: NotificationType.ERROR,
      })

      return
    }

    // stop if user clicks onto the same annotation twice
    if (firstAnnotation.internalId === secondAnnotation.internalId) {
      setPolygonEditMode(PolygonEditMode.NONE)
      handleNotification({
        title: 'Invalid selection',
        message: 'Cannot merge polygon with itself',
        type: NotificationType.ERROR,
      })
      return
    }

    // convert annotations into the legacy format to be supported by the backend
    const firstLegacyAnnotation: LegacyAnnotation =
      legacyHelper.convertAnnoToOldFormat(firstAnnotation)
    const secondLegacyAnnotation: LegacyAnnotation =
      legacyHelper.convertAnnoToOldFormat(secondAnnotation)

    // Resolve the label for the resultant polygon:
    // keep the label only if both annotations share exactly the same single label,
    // otherwise the result gets no label.
    const firstLabel = firstAnnotation.labelIds
    const secondLabel = secondAnnotation.labelIds
    const sameLabel =
      firstLabel.length === 1 &&
      secondLabel.length === 1 &&
      firstLabel[0] === secondLabel[0]
    pendingPolygonLabelIds.current = sameLabel ? [...firstLabel] : []

    setIsSiaLoading(true)
    switch (polygonEditMode) {
      case PolygonEditMode.MERGE:
        mergePolygons({
          firstPolygon: firstLegacyAnnotation,
          secondPolygon: secondLegacyAnnotation,
        })
        break
      case PolygonEditMode.INTERSECT:
        intersectPolygons({
          firstPolygon: firstLegacyAnnotation,
          secondPolygon: secondLegacyAnnotation,
        })
        break
      case PolygonEditMode.DIFFERENCE:
        diffPolygons({
          firstPolygon: firstLegacyAnnotation,
          secondPolygon: secondLegacyAnnotation,
        })
        break
    }
  }

  const createAnnotation = (annotation: Annotation) => {
    // reset polygon edit mode
    setPolygonEditMode(PolygonEditMode.NONE)
    setCurrentlySelectedAnnotation(annotation)

    const newAnnotation: Annotation = {
      ...annotation,
      status: AnnotationStatus.CREATING, // mark as new so the anno is created at the server
    }
    const annotationInOldFormat: LegacyAnnotation =
      legacyHelper.convertAnnoToOldFormat(newAnnotation)

    // satisfy linter
    if (annoData === undefined) return

    // get the time spent on the image (rounded by 2 decimals)
    const imageEditTime: number = TimeUtils.getRoundedDuration(
      imageLoadedTimestamp,
      performance.now(),
    )

    const currentImageData = annoData.image

    // add the time it took the user to edit the anno to the image time
    const newAnnoTime: number = currentImageData.annoTime + imageEditTime

    const imageData = {
      imgId: currentImageData.id,
      imgActions: currentImageData.imgActions,
      annoTime: newAnnoTime,
    }

    const createAnnotationData: EditAnnotationData = {
      annoTaskId,
      annotation: {
        ...annotationInOldFormat,
        // special case for created annos: the server saves the anno and returns this id back as 'tempId'
        // use SIAs internalId for identifying the annotation when the response arrived
        id: `new-${newAnnotation.internalId}`,
      },
      imageEditData: imageData,
    }

    sendCreateAnnotation(createAnnotationData)
  }

  const deleteAnnotation = (annotation: Annotation) => {
    // satisfy linter
    if (annoData === undefined) return

    // get the time spent on the image (rounded by 2 decimals)
    const imageEditTime: number = TimeUtils.getRoundedDuration(
      imageLoadedTimestamp,
      performance.now(),
    )

    const currentImageData = annoData.image

    // add the time it took the user to edit the anno to the image time
    const newAnnoTime: number = currentImageData.annoTime + imageEditTime

    const imageData = {
      imgId: currentImageData.id,
      imgActions: currentImageData.imgActions,
      annoTime: newAnnoTime,
    }

    const deletedAnnotation = {
      ...annotation,
      status: AnnotationStatus.DELETED,
    }

    // Always prefer the mapping over externalId — mapping reflects the most recently
    // assigned DB id after any delete+recreate cycles. externalId may be stale.
    const mappedId = annotationIdMappingRef.current[deletedAnnotation.internalId]
    if (mappedId) {
      deletedAnnotation.externalId = `${mappedId}`
    } else if (deletedAnnotation.externalId == '') {
      // Create response not yet arrived — queue until DB id is known.
      const annotationInOldFormat = legacyHelper.convertAnnoToOldFormat(deletedAnnotation)
      pendingDeletesRef.current[deletedAnnotation.internalId] = {
        annoTaskId,
        annotation: annotationInOldFormat,
        imageEditData: imageData,
      }
      setCurrentlySelectedAnnotation(undefined)
      return
    }

    const annotationInOldFormat = legacyHelper.convertAnnoToOldFormat(deletedAnnotation)
    const deleteAnnotationData: EditAnnotationData = {
      annoTaskId,
      annotation: annotationInOldFormat,
      imageEditData: imageData,
    }
    sendDeleteAnnotation(deleteAnnotationData)
    // Only clear the mapping when its used
    if (mappedId) delete annotationIdMappingRef.current[deletedAnnotation.internalId]
    setCurrentlySelectedAnnotation(undefined)
  }

  const editAnnotation = (annotation: Annotation) => {
    // do nothing when still creating annotation
    // @TODO adapt backend to support partly-finished annotations
    if (annotation.status === AnnotationStatus.CREATING) return

    // the polygon result throws the created and changed event at the same time
    // we only need the created event since it already contains all coordinates
    if (polygonEditMode !== PolygonEditMode.NONE) return

    setCurrentlySelectedAnnotation(annotation)

    // remember annotation label (set it as the default label when switching the image)
    if (annotation.labelIds !== undefined && annotation.labelIds.length > 0)
      setDefaultLabelId(annotation.labelIds[0])

    const newAnnotation = { ...annotation }

    if (annotation.status === AnnotationStatus.CREATED) {
      // mark annoation only as changed if it made contact with the server once
      // (keeps new annotations new)
      newAnnotation.status = AnnotationStatus.CHANGED

      // search for an external anno id in the mapping
      const externalAnnoId = annotationIdMappingRef.current[newAnnotation.internalId]
      if (externalAnnoId) {
        newAnnotation.externalId = externalAnnoId
      } else {
        // The createAnnotation response hasn't arrived yet — no DB id available.
        // Queue this edit so it can be sent once the server responds with the real id.
        if (annoData === undefined) return
        const imageEditTime: number = TimeUtils.getRoundedDuration(
          imageLoadedTimestamp,
          performance.now(),
        )
        const currentImageData = annoData.image
        const imageData = {
          imgId: currentImageData.id,
          imgActions: currentImageData.imgActions,
          annoTime: currentImageData.annoTime + imageEditTime,
        }
        // overwrite any previous pending edit for this annotation (last label wins)
        pendingEditsRef.current[newAnnotation.internalId] = {
          annoTaskId,
          annotation: legacyHelper.convertAnnoToOldFormat(newAnnotation),
          imageEditData: imageData,
        }
        return
      }
    }

    // Always prefer the mapping over externalId — mapping reflects the most recently
    // assigned DB id after any delete+recreate cycles. externalId in SIA's history
    // snapshots may be stale (pointing to a deleted DB row).
    const mappedId = annotationIdMappingRef.current[newAnnotation.internalId]
    if (mappedId) newAnnotation.externalId = `${mappedId}`

    const annotationInOldFormat = legacyHelper.convertAnnoToOldFormat(newAnnotation)

    // satisfy linter
    if (annoData === undefined) return

    // get the time spent on the image (rounded by 2 decimals)
    const imageEditTime: number = TimeUtils.getRoundedDuration(
      imageLoadedTimestamp,
      performance.now(),
    )

    const currentImageData = annoData.image

    // add the time it took the user to edit the anno to the image time
    const newAnnoTime: number = currentImageData.annoTime + imageEditTime

    const imageData = {
      imgId: currentImageData.id,
      imgActions: currentImageData.imgActions,
      annoTime: newAnnoTime,
    }

    const editAnnotationData: EditAnnotationData = {
      annoTaskId,
      annotation: annotationInOldFormat,
      imageEditData: imageData,
    }
    sendEditAnnotation(editAnnotationData)
  }

  const handleImageLabelsChanged = (selectedImageIds: number[]) => {
    // satisfy linter
    if (annoData === undefined) return

    // get the time spent on the image (rounded by 2 decimals)
    const imageEditTime: number = TimeUtils.getRoundedDuration(
      imageLoadedTimestamp,
      performance.now(),
    )

    const currentImageData = annoData.image

    // add the time it took the user to edit the anno to the image time
    const newAnnoTime: number = currentImageData.annoTime + imageEditTime

    const imageData: ImageLabelData = {
      imgId: currentImageData.id,
      imgActions: currentImageData.imgActions,
      imgLabelIds: selectedImageIds,
      imgLabelChanged: true,
      annoTime: newAnnoTime,
    }

    if (isReview) {
      sendUpdateImageLabel({ imageEditData: imageData, annoTaskId })
    } else {
      sendUpdateImageLabel(imageData)
    }
  }

  const junkImage = (newJunkState) => {
    // satisfy linter
    if (annoData === undefined) return

    // get the time spent on the image (rounded by 2 decimals)
    const imageEditTime: number = TimeUtils.getRoundedDuration(
      imageLoadedTimestamp,
      performance.now(),
    )

    const currentImageData = annoData.image

    // add the time it took the user to edit the anno to the image time
    const newAnnoTime: number = currentImageData.annoTime + imageEditTime

    const imageData = {
      imgId: currentImageData.id,
      annoTime: newAnnoTime,
      isJunk: newJunkState,
    }
    if (isReview) {
      sendJunkImage({ imageJunkData: imageData, annoTaskId })
    } else {
      sendJunkImage(imageData)
    }
    setCurrentlySelectedAnnotation(undefined)
  }

  const handleNotification = (messageObj: SIANotification) => {
    switch (messageObj.type) {
      case NotificationType.INFO:
        showInfo(messageObj.message)
        break
      case NotificationType.SUCCESS:
        showSuccess(messageObj.message)
        break
      case NotificationType.WARNING:
        showWarning(messageObj.message)
        break
      case NotificationType.ERROR:
        showError(messageObj.message)
        break
      default:
        break
    }
  }

  const resetWrapper = () => {
    window.removeEventListener('keydown', (e) => handleWrapperKeydown(e.key))
    annotationIdMappingRef.current = {}
    setPolygonEditMode(PolygonEditMode.NONE)
    setImageBlob(undefined)
  }

  const getSpecificImage = (imageId: number) => {
    resetWrapper()

    onSetAnnotationRequestData({
      direction: 'current',
      imageId: imageId,
    })
    setIsImageSearchActive(true)

    // handleClearSamHelperAnnos()
  }

  const handleJumpToImage = (toFirst: boolean) => {
    // image search is only active while the current image is part of the filtered results
    const boundaryList: { imageId: number }[] = isImageSearchActiveForCurrentImage
      ? filteredImageIds
      : isReview
      ? reviewImageList ?? []
      : siaImageList ?? []
    
      // list not loaded yet
    if (boundaryList.length === 0) return

    const targetImageId = toFirst
      ? boundaryList[0].imageId
      : boundaryList[boundaryList.length - 1].imageId

    // already on the target image — nothing to do
    if (targetImageId === imageId) return

    // search mode us stale (current image is not part of the filtered results) — end it
    if (isImageSearchActive && !isImageSearchActiveForCurrentImage) {
      setIsImageSearchActive(false)
    }
    
    setIsImageSearchButtonTooltipOpen(false)

    resetWrapper()
    onSetAnnotationRequestData({
      direction: 'current',
      imageId: targetImageId,
    })
  }

  const getFirstImage = () => {handleJumpToImage(true)}
  const getLastImage = () => {handleJumpToImage(false)}

  const handleNewImage = (isForward: boolean) => {
    // abort when going out of available image scope
    const { isFirst, isLast } = checkNavigationConstraints()
    if (isForward && isLast) {
      if (isReview) showInfo('End of annotated images.')
      return
    }
    if (!isForward && isFirst) return

    const currentImageId: number = imageRequestData!.imageId
    let newAnnotationRequestData: ImageSwitchData

    // stay inside the image search filter — but only while the current image is
    // actually part of it (the image sidebar is restricted to the filter, still
    // this can go stale e.g. when a new search returns no results)
    if (isImageSearchActiveForCurrentImage) {
      const nextImageInFilter: ImageSearchResult = imageSearch.getSearchImageId(
        currentImageId,
        isForward,
        filteredImageIds,
      )

      // filter boundary reached or current image left the filter — nothing to navigate to
      if (nextImageInFilter.imageId === -1) return

      // quickly hide tooltip - it gets visible again when the next image is loaded
      // otherwise the label button moved the toolbar in a way that the tooltip gets displaced
      setIsImageSearchButtonTooltipOpen(false)

      newAnnotationRequestData = {
        direction: 'current',
        imageId: nextImageInFilter.imageId,
      }
    } else {
      // search mode is stale (current image is not part of the filtered results) — end it
      if (isImageSearchActive) {
        setIsImageSearchActive(false)
        setIsImageSearchButtonTooltipOpen(false)
      }

      newAnnotationRequestData = {
        direction: isForward ? 'next' : 'prev',
        imageId: currentImageId,
      }
    }

    resetWrapper()
    onSetAnnotationRequestData(newAnnotationRequestData as ImageSwitchData)

    // handleClearSamHelperAnnos()
  }

  const getNextImage = () => {
    handleNewImage(true)
  }

  const getPreviousImage = () => {
    handleNewImage(false)
  }

  const submitAnnotask = () => {
    showDecision({
      title: 'Do you really want to finish the annotation task?',
      option1: {
        text: 'YES',
        callback: () => {
          // commit the last image by requesting next before finishing
          // this triggers set_labeled_state_for_last_image on the backend
          // pendingFinishRef ensures sindFinishAnnotask is called only after
          // the next-image request completes (see annoData useEffect above)
          pendingFinishRef.current = true
          onSetAnnotationRequestData({ direction: 'next', imageId: imageId })
        },
      },
      option2: {
        text: 'NO!',
        callback: () => {},
      },
    })
  }

  // const handleAddAnnotation = () => {
  //     if (annoData?.image?.id) {
  //         inferAnnotations(
  //             {
  //                 imageId: annoData.image.id,
  //                 modelId: siaConfiguration.inferenceModel.id,
  //                 prompts: {
  //                     points: samPoints.map((point: SamPoint) => ({
  //                         x: point.normX,
  //                         y: point.normY,
  //                         label: point.type,
  //                     })),
  //                     bbox: samBBox
  //                         ? {
  //                               xMin: samBBox.xMinNorm,
  //                               yMin: samBBox.yMinNorm,
  //                               xMax: samBBox.xMaxNorm,
  //                               yMax: samBBox.yMaxNorm,
  //                           }
  //                         : undefined,
  //                 },
  //             },
  //             {
  //                 onSuccess: () => {
  //                     showSuccess('Annotations inferred successfully!')
  //                     setSamBBox(undefined) // reset SAM bounding box
  //                     // getNewImage(image.id, 'current')
  //                     // props.getSiaAnnos(image.id, 'current')
  //                 },
  //                 onError: () => {
  //                     showError('An error occurred while inferring annotations!')
  //                 },
  //             },
  //         )
  //     } else {
  //         console.warn('No image id found!')
  //     }
  // }

  // const handleSamPointClick = (x, y, normX, normY, type) => {
  //     // @ts-expect-error disabling type check since it is a jsx file
  //     setSamPoints((prev) => [
  //         ...prev,
  //         {
  //             x: Math.round(x),
  //             y: Math.round(y),
  //             type,
  //             normX,
  //             normY,
  //         },
  //     ])
  // }

  // const handleUpdateSamBBox = (bbox) => {
  //     setSamBBox({
  //         ...bbox,
  //     })
  // }

  // const handleClearSamHelperAnnos = () => {
  //     setSamPoints([])
  //     setSamBBox(undefined)
  // }

  // handle image switching
  const handleWrapperKeydown = (key: string) => {
    switch (key) {
      case 'ArrowLeft':
        getPreviousImage()
        break
      case 'ArrowRight':
        getNextImage()
        break
    }
  }

  const handleBBoxReponse = useCallback(
    (response) => {
      // show errors to users
      if (response?.error) {
        handleNotification({
          title: 'Invalid selection',
          message: response.error,
          type: NotificationType.ERROR,
        })
        resetPolygonOperationState()
        return
      } else if (response?.errors) {
        // the response can contain multiple errors at once
        Object.keys(response.errors).forEach((errorTitle) =>
          handleNotification({
            title: errorTitle,
            message: response.errors[errorTitle],
            type: NotificationType.ERROR,
          }),
        )
        resetPolygonOperationState()
        return
      }

      // unexpected response shape — reset so the operation mode never gets stuck
      if (response?.data === undefined) return resetPolygonOperationState()

      const newBoxesInOldFormat: LegacyBboxData[] = response!.data
      const toolCoordinates: ToolCoordinates[] = newBoxesInOldFormat.map(
        (legacyBox: LegacyBboxData) => {
          return {
            type: AnnotationTool.BBox,
            coordinates: legacyHelper.convertBboxFormat(legacyBox),
          }
        },
      )

      const newPolygonOperationResult: PolygonOperationResult = {
        polygonsToCreate: toolCoordinates,
        annotationsToDelete: [],
      }
      isApplyingPolygonOperationResultRef.current = true
      setPolygonOperationResult(newPolygonOperationResult)
      setIsSiaLoading(false)
    },
    [resetPolygonOperationState],
  )

  // handles response after we did a polygon operation (HTTP request)
  const handlePolygonOperationResponse = (response) => {
    // show errors to user
    if (response?.error) {
      handleNotification({
        title: 'Invalid selection',
        message: response.error,
        type: NotificationType.ERROR,
      })
      resetPolygonOperationState()
      return
    } else if (response?.errors) {
      // the response can contain multiple errors at once
      Object.keys(response.errors).forEach((errorTitle) =>
        handleNotification({
          title: errorTitle,
          message: response.errors[errorTitle],
          type: NotificationType.ERROR,
        }),
      )
      resetPolygonOperationState()
      return
    }

    // unexpected response shape — reset so the operation mode never gets stuck
    if (response?.resultantPolygon === undefined) return resetPolygonOperationState()

    if (response?.type !== 'polygon') return resetPolygonOperationState()

    const { resultantPolygon } = response

    const toolCoordinates: ToolCoordinates = {
      type: AnnotationTool.Polygon,
      coordinates: resultantPolygon,
      labelIds: pendingPolygonLabelIds.current,
    }

    const annotationsToDelete: Annotation[] =
      currentlySelectedAnnotation !== undefined ? [currentlySelectedAnnotation] : []

    const newPolygonOperationResult: PolygonOperationResult = {
      polygonsToCreate: [toolCoordinates],
      annotationsToDelete,
    }

    // write update to SIA
    isApplyingPolygonOperationResultRef.current = true
    setPolygonOperationResult(newPolygonOperationResult)
    pendingPolygonLabelIds.current = undefined
    setIsSiaLoading(false)
  }

  const handleSelectAnnotation = (annotation: Annotation) => {
    const isPolygonOperationAutoSelection = isApplyingPolygonOperationResultRef.current
    isApplyingPolygonOperationResultRef.current = false
    // if we have a polygon edit mode selected we are currently searching for the second polygon to calculate
    if (
      !isPolygonOperationAutoSelection &&
      polygonEditMode != PolygonEditMode.NONE &&
      currentlySelectedAnnotation !== undefined
    ) {
      if (polygonEditMode === PolygonEditMode.BBOX) {
        setPolygonEditMode(PolygonEditMode.NONE)
        setCurrentlySelectedAnnotation(annotation)
        return
      }
      calculatePolygonOperation(currentlySelectedAnnotation, annotation)
    } else {
      setCurrentlySelectedAnnotation(annotation)
    }
  }

  const handleTimeTravel = (timeTravelChanges: TimeTravelChanges) => {
    if (annoData === undefined) return

    const currentImageData = annoData.image
    const imageEditData: ImageEditData = {
      imgId: currentImageData.id,
      imgActions: currentImageData.imgActions,
      annoTime: currentImageData.annoTime,
    }

    // SIA keeps externalId: '' on user-drawn annotations — resolve the real DB id from the ref or externalId.
    // Mapping is checked first — it reflects the most recently assigned DB id after any delete+recreate cycles.
    // externalId in history snapshots may be stale (pointing to a deleted DB row).
    // IMPORTANT: If a create is in-flight, don't use the mapping (stale DB ID from previous instance).
    const resolveDbId = (annotation: Annotation): string | null => {
      if (inFlightCreatesRef.current.has(annotation.internalId)) {
        return null
      }
      const mappedId = annotationIdMappingRef.current[annotation.internalId]
      if (mappedId) return `${mappedId}`
      if (annotation.externalId && annotation.externalId !== '') return annotation.externalId
      return null
    }

    // handle added annotations (redo — re-create a previously deleted annotation)
    for (const annotation of timeTravelChanges.addedAnnotations) {
      const newAnnotation: Annotation = {
        ...annotation,
        status: AnnotationStatus.CREATING,
      }
      const annotationInOldFormat: LegacyAnnotation =
        legacyHelper.convertAnnoToOldFormat(newAnnotation)

      const changes: EditAnnotationData = {
        annoTaskId,
        annotation: {
          ...annotationInOldFormat,
          // new-${internalId} lets the create response handler update annotationIdMappingRef with the fresh DB id.
          id: `new-${newAnnotation.internalId}`,
        },
        imageEditData,
      }
      // Mark as in-flight before sending to prevent resolveDbId from returning stale DB ID
      inFlightCreatesRef.current.add(newAnnotation.internalId)
      sendCreateAnnotation(changes)
    }

    // handle deleted annotations (undo — delete a previously created annotation)
    for (const annotation of timeTravelChanges.removedAnnotations) {
      const dbId = resolveDbId(annotation)

      if (!dbId) {
        // Create response not yet arrived — queue until DB id is known.
        const deletedAnnotation = {
          ...annotation,
          status: AnnotationStatus.DELETED,
        }
        const annotationInOldFormat = legacyHelper.convertAnnoToOldFormat(deletedAnnotation)
        pendingDeletesRef.current[annotation.internalId] = {
          annoTaskId,
          annotation: annotationInOldFormat,
          imageEditData,
        }
        continue
      }

      const deletedAnnotation = { ...annotation, status: AnnotationStatus.DELETED }
      const annotationInOldFormat = legacyHelper.convertAnnoToOldFormat(deletedAnnotation)
      const deleteAnnotationData: EditAnnotationData = {
        annoTaskId,
        annotation: { ...annotationInOldFormat, id: dbId },
        imageEditData,
      }
      sendDeleteAnnotation(deleteAnnotationData)
      // Clear stale mapping after delete to prevent reuse on recreate
      delete annotationIdMappingRef.current[annotation.internalId]
    }

    // handle changed annotations (undo/redo of edits — label changes, moves, etc.)
    for (const annotation of timeTravelChanges.changedAnnotations) {
      const dbId = resolveDbId(annotation)

      // Force CHANGED — history snapshots may carry LOADED ("database") which the backend ignores for content updates.
      const annotationToSend = { ...annotation, status: AnnotationStatus.CHANGED }

      if (!dbId) {
        // No DB id yet — queue as a pending edit to be flushed when create response arrives.
        pendingEditsRef.current[annotation.internalId] = {
          annoTaskId,
          annotation: legacyHelper.convertAnnoToOldFormat(annotationToSend),
          imageEditData,
        }
        continue
      }

      const annotationInOldFormat = legacyHelper.convertAnnoToOldFormat(annotationToSend)
      const editAnnotationData: EditAnnotationData = {
        annoTaskId,
        annotation: { ...annotationInOldFormat, id: dbId },
        imageEditData,
      }
      sendEditAnnotation(editAnnotationData)
    }
  }

  useEffect(() => {
    if (polygonDiffReponse === undefined) return
    handlePolygonOperationResponse(polygonDiffReponse)
  }, [polygonDiffReponse])

  useEffect(() => {
    if (polygonIntersectionReponse === undefined) return
    handlePolygonOperationResponse(polygonIntersectionReponse)
  }, [polygonIntersectionReponse])

  useEffect(() => {
    if (polygonUnionReponse === undefined) return
    handlePolygonOperationResponse(polygonUnionReponse)
  }, [polygonUnionReponse])

  useEffect(() => {
    if (bboxCreationResponse === undefined) return
    handleBBoxReponse(bboxCreationResponse)
  }, [bboxCreationResponse, handleBBoxReponse])

  const checkNavigationConstraints = (): FirstLastResult => {
    // || false -> catch undefined
    let isFirst: boolean = annoData?.image?.isFirst || false
    let isLast: boolean = annoData?.image?.isLast || false

    // check first and last for the restricted image selection if in search mode
    if (isImageSearchActiveForCurrentImage) {
      const firstLastResult: FirstLastResult = imageSearch.checkFirstLastImage(
        imageId,
        filteredImageIds,
      )

      isFirst = firstLastResult.isFirst
      isLast = firstLastResult.isLast
    }

    return { isFirst, isLast }
  }

  const renderAdditionalButtons = () => {
    const { isFirst, isLast } = checkNavigationConstraints()

    return (
      <>
        <CCol xs="auto">
         {annotationSettings.canEdit && (
          <PolygonEditButtons
            polygonEditMode={polygonEditMode}
            onPolygonEditModeChanged={(polygonEditMode: PolygonEditMode) => {
              // bbox calc only needs one annotation
              // trigger the bbox creation right away if theres already an anno selected
              if (
                polygonEditMode === PolygonEditMode.BBOX &&
                currentlySelectedAnnotation !== undefined &&
                ![AnnotationTool.BBox, AnnotationTool.Point].includes(
                  currentlySelectedAnnotation.type,
                )
              ) {
                const legacyAnnotation = legacyHelper.convertAnnoToOldFormat(
                  currentlySelectedAnnotation,
                )

                // conversion possible since we are limiting anno types
                const pointData: Point[] = legacyAnnotation.data as Point[]

                createBBox(pointData)
              }

              setPolygonEditMode(polygonEditMode)
            }}
          />
         )}
        </CCol>
        <CCol xs="2">
          <CButtonGroup>
           {annotationSettings.canEdit && (
            <ImageFilterButton
              isDisabled={isSiaLoading || noImagesLeft}
              appliedFilters={appliedImageFilters}
              tooltip={'Open Filter Options'}
              onFiltersChanged={setAppliedImageFilters}
              imageIsLoading={imageIsLoading}
              imageId={imageId}
            />
           )}
           {!isSingleImageReview && (
            <CoreIconButton
              toolTip="Open image search"
              color="primary"
              disabled={!isReview}
              icon={faSearch}
              onClick={() => {
                setIsImgSearchModalVisible(true)
              }}
            />
          )}
            {isImageSearchActiveForCurrentImage && !isSingleImageReview &&(
              <CoreIconButton
                toolTip={
                  isImageSearchActiveForCurrentImage
                    ? 'Image search mode - click to exit'
                    : 'Open image search'
                }
                color={isImageSearchActive ? 'danger' : 'primary'}
                icon={faMagnifyingGlassMinus}
                onClick={() => {
                  setIsImageSearchActive(false)
                  setIsImageSearchButtonTooltipOpen(false)
                }}
                isOutline={false}
              />
            )}
          </CButtonGroup>
        </CCol>
        {!isSingleImageReview && (
        <CCol xs="2">
          <NavigationButtons
            isFirstImage={isFirst || noImagesLeft}
            isLastImage={isLast || noImagesLeft}
            isImageSearchActive={isImageSearchActiveForCurrentImage}
            isReview={isReview}
            onFirstImagePressed={getFirstImage}
            onLastImagePressed={getLastImage}
            onNextImagePressed={getNextImage}
            onPreviousImagePressed={getPreviousImage}
            onSubmitAnnotask={submitAnnotask}
          />
        </CCol>
        )}
        {extraToolbarButtons && (
          <CCol xs="auto" className="ms-auto">{extraToolbarButtons}</CCol>
        )}

        {/* {siaConfiguration?.inferenceModel?.id && (
                    <CCol>
                        <CBadge color="dark">
                            Inference Model:
                            {' ' + siaConfiguration.inferenceModel.displayName}
                        </CBadge>
                        <CButton
                            onClick={handleAddAnnotation}
                            disabled={
                                isInferenceLoading ||
                                (siaConfiguration.inferenceModel.modelType ===
                                    INFERENCE_MODEL_TYPE.SAM &&
                                    samPoints.length === 0 &&
                                    (samBBox === null || samBBox.width === 0))
                            }
                        >
                            Infer Annotation
                        </CButton>
                    </CCol>
                )} */}
      </>
    )
  }

  const wrapperStyle: CSSProperties = {
    // use the max available height as a flex child
    flex: '1 1 auto',
    minHeight: 0,

    // give the max available height to the next child
    display: 'flex',
    flexDirection: 'column',
  }

  const noImagesLeft = annoData !== undefined && !annoData?.image?.id

  return (
    <>
      {noImagesLeft && (
        <CAlert color="warning" className="m-3" style={{ fontSize: '1.1rem' }}>
          {lockedImgCount > 0 ? (
            <>
              <strong>No images available to annotate.</strong>
              <br />
              Images waiting to be released by Admin: <strong>{lockedImgCount}</strong>
            </>
          ) : isReview ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <strong>No annotated images found. Annotations have not been submitted for this task yet.</strong>
              {onRefresh && (
                <CoreIconButton
                  icon={faRotateRight}
                  toolTip={isRefreshing ? 'Checking...' : 'Check for new annotations'}
                  isLoading={isRefreshing}
                  onClick={async () => {
                    setIsRefreshing(true)
                    await onRefresh()
                    setIsRefreshing(false)
                  }}
                />
              )}
            </div>
          ) : (
            <strong>No images left to annotate.</strong>
          )}
        </CAlert>
      )}
      {isImageSearchEnabled && (
        <SIAImageSearchModal
          isAnnotaskReview={!isDatasetMode}
          id={isDatasetMode ? datasetId : annoTaskId}
          isVisible={isImgSearchModalVisible}
          setIsVisible={setIsImgSearchModalVisible}
          onChooseImage={getSpecificImage}
          possibleAnnotaskLabels={possibleLabels!}
          onSearchResult={setFilteredImageIds}
          currentImageId={imageId}
        />
      )}
      {!noImagesLeft && (
        <div
          style={{ ...wrapperStyle, position: 'relative' }}
          onKeyDown={(e) => {
            if (!e.repeat && !isSingleImageReview) handleWrapperKeydown(e.key)
          }}
          tabIndex={0}
        >
          <Sia
            allowedTools={allowedTools}
            annotationSettings={annotationSettings}
            defaultAnnotationTool={defaultAnnotationTool}
            defaultLabelId={defaultLabelId}
            image={imageBlob}
            uiConfig={{ imageCentered: true }}
            initialAnnotations={initialAnnotations}
            initialImageLabelIds={annoData?.image?.labelIds}
            initialIsImageJunk={annoData?.image?.isJunk}
            isLoading={isSiaLoading}
            isPolygonSelectionMode={polygonEditMode !== PolygonEditMode.NONE}
            possibleLabels={displayPossibleLabels!}
            polygonOperationResult={polygonOperationResult}
            additionalButtons={renderAdditionalButtons()}
            onAnnoChanged={editAnnotation}
            onAnnoCreated={(annotation) => {
              // do nothing when initially creating an annotation
              // @TODO adapt backend to support partly-finished annotations
            }}
            onAnnoCreationFinished={createAnnotation}
            onAnnoCreationRejected={() => resetPolygonOperationState()}
            onPolygonOperationInterrupted={resetPolygonOperationState}
            onAnnoDeleted={deleteAnnotation}
            onImageLabelsChanged={handleImageLabelsChanged}
            onIsImageJunk={junkImage}
            onNotification={handleNotification}
            onSelectAnnotation={handleSelectAnnotation}
            onTimeTravel={handleTimeTravel}
          />
          {!imageBlob && !isSiaLoading && (
            <div
              style={{
                position: 'absolute',
                width: '100%',
                height: '100%',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                zIndex: 10,
              }}
            >
              <CSpinner />
            </div>
          )}
        </div>
      )}
    </>
  )
}

export default SiaWrapper
