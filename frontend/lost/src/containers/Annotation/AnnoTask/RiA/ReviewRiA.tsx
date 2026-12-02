import { ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { useQueryClient } from 'react-query'
import { useTranslation } from 'react-i18next'
import { CAlert, CButton, CButtonGroup, CDropdown, CDropdownItem, CDropdownMenu, CDropdownToggle, CTooltip } from '@coreui/react'
import {
  faBan,
  faEye,
  faEyeSlash,
  faMagnifyingGlassMinus,
  faRotateRight,
  faSearch,
  faSearchMinus,
  faSearchPlus,
  faSquareCheck as faSquareCheckSolid,
} from '@fortawesome/free-solid-svg-icons'
import { faSquareCheck as faSquareCheckOutline } from '@fortawesome/free-regular-svg-icons'
import CenteredSpinner from '../../../../components/CenteredSpinner'
import CoreIconButton from '../../../../components/CoreIconButton'
import siaApi, { DatasetReviewImageListItem, ReviewImageListItem, useBulkImageJunk, useGetDatasetReviewImageList, useGetReviewImageList } from '../../../../api/dataset/dataset_review'
import imageSearch from '../../SIA/imageSearch'
import SIAImageSearchModal from '../../../Datasets/SIAImageSearchModal'
import RiAGridImage from './RiAGridImage'
import ReviewImageModal from './ReviewImageModal'
import RiAPagination from './RiAPagination'
import './RiA.scss'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'

const MIN_ZOOM = 20
const MAX_ZOOM = 1920

// group a dataset-scoped image list per annotask — insertion order keeps the backend's annotask order
const groupByAnnotask = (items: DatasetReviewImageListItem[]) => {
  const groups = new Map<
    number,
    {
      annotaskId: number
      annotaskName: string
      items: DatasetReviewImageListItem[]
    }
  >()
  for (const item of items) {
    const group = groups.get(item.annotaskId)
    if (group) group.items.push(item)
    else
      groups.set(item.annotaskId, {
        annotaskId: item.annotaskId,
        annotaskName: item.annotaskName,
        items: [item],
      })
  }
  return [...groups.values()]
}

export type RiAPreference<T> = {
  value: T
  // accepts functional updaters so the grid keeps its setZoom((z) => …) style unchanged
  set: (value: T | ((prev: T) => T)) => void
}

type ReviewRiAProps = {
  annotaskId?: number
  datasetId?: number
  // view-mode switch (Image|Grid) injected by review page
  viewSwitch?: ReactNode
  // switch back to same image (grid -> single image review)
  onActiveImageChange?: (imageId: number) => void
  // current image that's being viewed
  activeImageId?: number
  zoomState: RiAPreference<number>
  pageSizeState: RiAPreference<number>
  showAnnosState: RiAPreference<boolean>
}

const ReviewRiA = ({ annotaskId, datasetId, viewSwitch, onActiveImageChange, activeImageId, zoomState, pageSizeState, showAnnosState}: ReviewRiAProps) => {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  // preferences come from the review page (survive toggling) — aliases keep every call site unchanged
  const { value: zoom, set: setZoom } = zoomState
  const { value: pageSize, set: setPageSize } = pageSizeState
  const { value: showAnnos, set: setShowAnnos } = showAnnosState
  // image ids of an active image search — restricts the grid to the filtered images
  const [filterIds, setFilterIds] = useState<number[] | null>(null)
  const [isSearchModalVisible, setIsSearchModalVisible] = useState(false)
  const [openImageId, setOpenImageId] = useState<number | null>(null)
  const openImage = (id: number) => {
    setOpenImageId(id)
    onActiveImageChange?.(id)
  }
  // draw all 2D annos on the grid thumbnails (default on — review is about seeing what was drawn)
  const [page, setPage] = useState(0)

  const isDatasetMode = datasetId !== undefined

  const {data: annotaskImageList,isLoading: annotaskIsLoading,refetch: refetchAnnotaskList,} = useGetReviewImageList(annotaskId)

  const {data: datasetImageList,isLoading: datasetIsLoading,refetch: refetchDatasetList,} = useGetDatasetReviewImageList(datasetId)

  const imageList = (
    isDatasetMode ? datasetImageList : annotaskImageList
  ) as DatasetReviewImageListItem[] | undefined // superset — sections code reads annotask fields only in dataset scope
  const isLoading = isDatasetMode ? datasetIsLoading : annotaskIsLoading
  const refetchImageList = isDatasetMode ? refetchDatasetList : refetchAnnotaskList

  const { data: possibleLabels } = siaApi.useGetPossibleLabels(annotaskId ?? -1)

  const zoomIn = () => setZoom((z) => Math.min(z * 1.2, MAX_ZOOM))
  const zoomOut = () => setZoom((z) => Math.max(z * 0.8, MIN_ZOOM))
  const gridRef = useRef<HTMLDivElement>(null)

  // ctrl+wheel zoom — window-level so the listener can never miss its attach,
  // but only applied while the cursor is over the grid and never with the modal open
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return // plain wheel keeps scrolling the page
      if (openImageId !== null) return // modal open — the modal canvas owns the wheel
      const el = gridRef.current
      if (!el || !el.contains(e.target as Node)) return // outside the grid — browser keeps its zoom
      e.preventDefault()
      setZoom((z) => {
        const factor = e.deltaY < 0 ? 1.1 : 0.9
        return Math.min(Math.max(z * factor, MIN_ZOOM), MAX_ZOOM)
      })
    }
    window.addEventListener('wheel', onWheel, { passive: false })
    return () => window.removeEventListener('wheel', onWheel)
  }, [openImageId])

  const filtered = imageSearch.restrictImageListToFilter(imageList ?? [], filterIds)
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, pageCount - 1)
  const paged = filtered.slice(safePage * pageSize, (safePage + 1) * pageSize)
  const filteredByAnnotask = useMemo(() => groupByAnnotask(filtered), [filtered])

  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  // annotask-level selections from the section headers — junking these spans pages
  const [selectedAnnotaskIds, setSelectedAnnotaskIds] = useState<Set<number>>(new Set())
  const { mutateAsync: bulkJunkAsync } = useBulkImageJunk()

  const sectionAllSelected = (annotaskId: number) => {
    if (selectedAnnotaskIds.has(annotaskId)) return true
    const section = filteredByAnnotask.find((g) => g.annotaskId === annotaskId)
    return !!section && section.items.length > 0 && section.items.every((i) => selectedIds.has(i.imageId))
  }

  const toggleSelected = (item: ReviewImageListItem) => {
    const atId = isDatasetMode ? (item as DatasetReviewImageListItem).annotaskId : null
    if (atId != null && sectionAllSelected(atId)) {
      setSelectedAnnotaskIds((prev) => {
        const next = new Set(prev)
        next.delete(atId)
        return next
      })
      setSelectedIds((prev) => {
        const next = new Set(prev)
        paged
          .filter((p) => (p as DatasetReviewImageListItem).annotaskId === atId)
          .forEach((p) => next.add(p.imageId))
        next.delete(item.imageId)
        return next
      })
      return
    }
    setSelectedIds((prev) => {
      const next = new Set(prev)
      next.has(item.imageId) ? next.delete(item.imageId) : next.add(item.imageId)
      return next
    })
  }

  const pageIds = paged.map((item) => item.imageId)
  // union — the page icon reflects header-driven checks too (annotask-level selections)
  const allPageSelected =
    paged.length > 0 &&
    paged.every(
      (item) =>
        selectedIds.has(item.imageId) ||
        (isDatasetMode && selectedAnnotaskIds.has((item as DatasetReviewImageListItem).annotaskId)),
    )

  const toggleSelectPage = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (allPageSelected) pageIds.forEach((id) => next.delete(id))
      else pageIds.forEach((id) => next.add(id))
      return next
    })
    // unselecting the page also clears its annotask-level selections —
    // their visible cells were "selected on this page"
    if (allPageSelected && isDatasetMode) {
      setSelectedAnnotaskIds((prev) => {
        const next = new Set(prev)
        paged.forEach((item) => next.delete((item as DatasetReviewImageListItem).annotaskId))
        return next
      })
    }
  }

  const toggleSelectSection = (annotaskId: number) => {
    if (sectionAllSelected(annotaskId)) {
      // uncheck — deselect everything of this annotask (both levels)
      setSelectedAnnotaskIds((prev) => {
        const next = new Set(prev)
        next.delete(annotaskId)
        return next
      })
      setSelectedIds((prev) => {
        const next = new Set(prev)
        filteredByAnnotask
          .find((g) => g.annotaskId === annotaskId)
          ?.items.forEach((i) => next.delete(i.imageId))
        return next
      })
    } else {
      // check — whole-annotask selection, junk spans pages
      setSelectedAnnotaskIds((prev) => {
        const next = new Set(prev)
        next.add(annotaskId)
        return next
      })
    }
  }
  // cell selections stay page-scoped — header selections span the whole annotask.
  // cell ids under a header-selected annotask are redundant (already covered) and excluded.
  const cellSelectedItems = paged.filter(
    (item) =>
      selectedIds.has(item.imageId) &&
      !(isDatasetMode && selectedAnnotaskIds.has((item as DatasetReviewImageListItem).annotaskId)),
  )
  const headerTargets = [...selectedAnnotaskIds].flatMap((atId) => {
    const section = filteredByAnnotask.find((g) => g.annotaskId === atId)
    return section ? [{ annotaskId: atId, items: section.items }] : []
  })
  const hasJunkTargets = cellSelectedItems.length > 0 || headerTargets.length > 0
  const allTargetsJunked =
    hasJunkTargets &&
    cellSelectedItems.every((item) => item.isJunk) &&
    headerTargets.every((t) => t.items.every((item) => item.isJunk))

  // junk bulk in flight — disables the button (no double-fire) and spins its icon
  const [isJunking, setIsJunking] = useState(false)

  const handleJunkSelection = async () => {
    if (!hasJunkTargets || isJunking) return
    const isJunk = !allTargetsJunked
    setIsJunking(true)

    // header selections — the whole annotask, spans pages
    const requests = headerTargets.map((t) =>
      bulkJunkAsync({ imageIds: t.items.map((i) => i.imageId), annoTaskId: t.annotaskId, isJunk }),
    )
    // cell selections — page-scoped, one bulk call per annotask
    const byTask = new Map<number, number[]>()
    for (const item of cellSelectedItems) {
      const atId = isDatasetMode ? (item as DatasetReviewImageListItem).annotaskId : (annotaskId ?? -1)
      byTask.set(atId, [...(byTask.get(atId) ?? []), item.imageId])
    }
    for (const [atId, imageIds] of byTask) {
      requests.push(bulkJunkAsync({ imageIds, annoTaskId: atId, isJunk }))
    }

    // allSettled, NOT all — one failed call must not skip the final refresh.
    // per-call failures already toast via the hook-level onError in useBulkImageJunk.
    await Promise.allSettled(requests)

    setIsJunking(false)
    setSelectedIds(new Set())
    setSelectedAnnotaskIds(new Set())
    // exactly ONE list refetch after every commit is in — one atomic grid update
    void refetchImageList()
  }

  // page-sync — jump to the page containing the reviewed image.
  // deps are deliberately [activeImageId] only so manual paging and Amount changes are never fought
  useEffect(() => {
    if (activeImageId == null) return
    const idx = filtered.findIndex((item) => item.imageId === activeImageId)
    if (idx >= 0) setPage(Math.floor(idx / pageSize))
  }, [activeImageId])

  const renderCell = (item: ReviewImageListItem) => (
    <RiAGridImage
      key={item.imageId}
      item={item}
      height={zoom}
      showAnnos={showAnnos}
      isActive={item.imageId === activeImageId}
      isSelected={
        selectedIds.has(item.imageId) ||
        (isDatasetMode && selectedAnnotaskIds.has((item as DatasetReviewImageListItem).annotaskId))
      }
      onToggleSelected={() => toggleSelected(item)}
      onOpen={() => openImage(item.imageId)}
    />
  )

  const closeModal = () => {
    setOpenImageId(null)
    // refresh junk/label state shown in the grid
    void refetchImageList()
    queryClient.invalidateQueries(['miaimage']) // thumbnail queries marked invalid
    queryClient.invalidateQueries(['getsiareviewannos']) // active review refetches
  }

  const editRefreshTimer = useRef<number | undefined>(undefined)

  const handleModalEdit = () => {
      window.clearTimeout(editRefreshTimer.current)
      editRefreshTimer.current = window.setTimeout(() => {
        if (openImageId === null) return
        queryClient.invalidateQueries(['miaimage', {
          imageId: openImageId,
          addContext: -1,
          drawAnno: showAnnos,
          type: 'imageBased',
        }])
        void refetchImageList()
      }, 500)
  }

  if (isLoading) return <CenteredSpinner />

  if (!imageList || imageList.length === 0) {
    return (
      <CAlert color="warning" className="m-3" style={{ fontSize: '1.1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <strong>{t('review.noAnnotatedImages')}</strong>
          <CoreIconButton
            icon={faRotateRight}
            toolTip={t('review.checkForNewAnnotations')}
            onClick={() => void refetchImageList()}
          />
        </div>
      </CAlert>
    )
  }

  return (
    <>
      <SIAImageSearchModal
        isAnnotaskReview={!isDatasetMode}
        id={annotaskId ?? datasetId ?? -1}
        isVisible={isSearchModalVisible}
        setIsVisible={setIsSearchModalVisible}
        possibleAnnotaskLabels={isDatasetMode ? [] : possibleLabels}
        onChooseImage={(imageId) => {
          setIsSearchModalVisible(false)
          openImage(imageId)
        }}
        onSearchResult={(results) => {
          setFilterIds(results.map((result) => result.imageId))
          setPage(0)
          setSelectedIds(new Set())
          setSelectedAnnotaskIds(new Set())
        }}
        currentImageId={-1}
      />
      {openImageId !== null && (
        <ReviewImageModal
          annotaskId={isDatasetMode ? undefined : annotaskId}
          datasetId={datasetId}
          imageId={openImageId}
          imageIds={filtered.map((item) => item.imageId)}
          onNavigate={(id) => { 
            openImage(id)
            const idx = filtered.findIndex((item) => item.imageId === id)
            if (idx >= 0) setPage(Math.floor(idx / pageSize))
            }
          }
          onAnnoDataChanged={handleModalEdit}
          onClose={closeModal}
        />
      )}
      <div className="ria-toolbar">
        <CButtonGroup>
          <CTooltip content={t('review.imageSearch')}>
          <CButton
            color="primary"
            onClick={() => setIsSearchModalVisible(true)}
          ><FontAwesomeIcon icon={faSearch}/></CButton>
          </CTooltip>
          {filterIds && (
            <CTooltip content={t('review.clearFilter')}>
              <CButton
                color="danger"
                onClick={() => {
                  setFilterIds(null)
                  setPage(0)
                  setSelectedIds(new Set())
                  setSelectedAnnotaskIds(new Set())
                }}
              >
                <FontAwesomeIcon icon={faMagnifyingGlassMinus} size="1x" />
              </CButton>
            </CTooltip>
          )}
          <CTooltip content={showAnnos ? t('review.hideAnnos') : t('review.showAnnos')}>
            <CButton
              color={showAnnos ? 'primary' : 'secondary'}
              variant={!showAnnos ? 'outline' : undefined}
              onClick={() => setShowAnnos((s) => !s)}
            >
              <FontAwesomeIcon icon={showAnnos ? faEye : faEyeSlash} size="1x" />
            </CButton>
          </CTooltip>
          <CTooltip content={allPageSelected ? t('review.unselectPage') : t('review.selectPage')}>
            <CButton
                color="primary"
                variant={!allPageSelected ? 'outline' : undefined}
                onClick={toggleSelectPage}>
                <FontAwesomeIcon icon={allPageSelected ? faSquareCheckSolid : faSquareCheckOutline} />
            </CButton>
          </CTooltip>
          <CTooltip content={allTargetsJunked ? t('review.unjunkSelected') : t('review.junkSelected')}>
            <CButton
              color="primary"
              variant={!allTargetsJunked ? 'outline' : undefined}
              disabled={!hasJunkTargets || isJunking}
              onClick={handleJunkSelection}
            >
              <FontAwesomeIcon icon={faBan} spin={isJunking} />
            </CButton>
          </CTooltip>
        </CButtonGroup>
        <span className="ria-toolbar-count">
          {t('review.showingRanged', {
              from: safePage * pageSize + 1,
              to: safePage * pageSize + paged.length,
              total: filtered.length,
           })}
        </span>
        <CButtonGroup>
        <CDropdown>
          <CDropdownToggle color='primary' variant='outline' caret>Amount</CDropdownToggle>
          <CDropdownMenu>
            {[1,5,10,20,50,100,150,200].map((n) => (
              <CDropdownItem key={n} onClick={() => {setPageSize(n); setPage(0); setSelectedIds(new Set()); setSelectedAnnotaskIds(new Set())}}>{n}</CDropdownItem>
            ))}
          </CDropdownMenu>
        </CDropdown>
        <CTooltip content={t('review.zoomOut')}>  
          <CButton color="primary" variant="outline" onClick={zoomOut}><FontAwesomeIcon icon={faSearchMinus} /></CButton>
        </CTooltip> 
        <CTooltip content={t('review.zoomIn')}>
          <CButton color="primary" variant="outline" onClick={zoomIn}><FontAwesomeIcon icon={faSearchPlus} /></CButton>
        </CTooltip>
        </CButtonGroup>
        {viewSwitch}
      </div>
      <div ref={gridRef}>
        {isDatasetMode ? (
          groupByAnnotask(paged).map((group) => (
            <div className="ria-section" key={group.annotaskId}>
              <div className="ria-section-header">
                  <input
                     type="checkbox"
                     className="ria-section-select"
                     checked={sectionAllSelected(group.annotaskId)}
                     onChange={() => toggleSelectSection(group.annotaskId)}
                     title={
                       sectionAllSelected(group.annotaskId)
                         ? t('review.unselectSection')
                         : t('review.selectSection')
                     }
                   />
                {group.annotaskName}{' '}
                <span>
                  ({filteredByAnnotask.find((g) => g.annotaskId === group.annotaskId)?.items.length ?? group.items.length})
                </span>
              </div>
              <div className="ria-images">{group.items.map(renderCell)}</div>
            </div>
          ))
        ) : (
          <div className="ria-images">{paged.map(renderCell)}</div>
        )}
      </div>
      <RiAPagination page={safePage} pageCount={pageCount} 
        onChange={(p) => {
          setPage(p)
          setSelectedIds(new Set())
          setSelectedAnnotaskIds(new Set())
        }}/>
    </>
  )
}

export default ReviewRiA