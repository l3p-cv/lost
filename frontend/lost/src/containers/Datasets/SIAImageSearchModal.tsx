import {
  CCol,
  CFormInput,
  CInputGroup,
  CInputGroupText,
  CModal,
  CModalBody,
  CModalHeader,
  CRow,
} from '@coreui/react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import {
  createColumnHelper,
  getCoreRowModel,
  getExpandedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  useReactTable,
} from '@tanstack/react-table'
import { useEffect, useState, useLayoutEffect } from 'react'
import { faArrowRight, faEllipsis, faSearch } from '@fortawesome/free-solid-svg-icons'

import { faSquare, faSquareCheck } from '@fortawesome/free-regular-svg-icons'
import * as datasetReviewApi from '../../api/dataset/dataset_review'
import { Label, TagLabel } from 'lost-sia'
import CoreIconButton from '../../components/CoreIconButton'
import BaseContainer from '../../components/BaseContainer'
import CoreDataTable from '../../components/CoreDataTable'
import BaseModal from '../../components/BaseModal'

export type ImageSearchResult = {
  imageId: number
  annotaskId: number
}

type SIAImageSearchModalProps = {
  isAnnotaskReview: boolean
  id: number
  isVisible: boolean
  possibleAnnotaskLabels: Label[]
  setIsVisible: (isVisible: boolean) => void
  onChooseImage: (imageId: number) => void
  onSearchResult: (imageIdList: ImageSearchResult[]) => void
  currentImageId?: number
}

const SIAImageSearchModal = ({
  isAnnotaskReview,
  id,
  isVisible,
  possibleAnnotaskLabels,
  setIsVisible,
  onChooseImage,
  onSearchResult = () => {},
  currentImageId,
}: SIAImageSearchModalProps) => {
  const { data: possibleDatasetLabels, refetch: reloadPossibleDatasetLabels } =
    datasetReviewApi.useGetDatasetPossibleLabels(id)
  const { data: searchResults, mutate: doSearch } =
    datasetReviewApi.useImageSearch(isAnnotaskReview)
  const [enteredSearch, setEnteredSearch] = useState('')
  const [isFirstSearch, setIsFirstSearch] = useState(true)
  const [tableData, setTableData] = useState(() => [])
  const [selectedFilterLabels, setSelectedFilterLabels] = useState<number[]>(() => [])
  const [possibleImageLabels, setPossibleImageLabels] = useState<Label[]>([])
  const [labelsExpanded, setLabelsExpanded] = useState(false)
  const [labelFilter, setLabelFilter] = useState('')
  const [chipsNode, setChipsNode] = useState<HTMLDivElement | null>(null)
  const [labelsOverflow, setLabelsOverflow] = useState(false)
  const [labelDense, setLabelDense] = useState(false)

  useLayoutEffect(() => {
    if (!chipsNode) return // modal content not mounted yet
    const check = () => {
      if (chipsNode.clientWidth === 0) return // modal hidden/fading
      const gaps = 5 * Math.max(chipsNode.children.length - 1, 0) // columnGap
      const fill =
        [...chipsNode.children].reduce((w, c) => w + (c as HTMLElement).offsetWidth, 0) +
        gaps
      const fits = fill <= chipsNode.clientWidth
      setLabelsOverflow(!fits)
      setLabelDense(!fits)
      // nothing left to expand — release the state so the ⋯ can hide
      if (labelsExpanded && fits) setLabelsExpanded(false)
    }
    check()
    const ro = new ResizeObserver(check)
    ro.observe(chipsNode)
    return () => ro.disconnect()
  }, [chipsNode, labelFilter, possibleImageLabels, isVisible, labelsExpanded])

  useEffect(() => {
    // dataset review: get a list of all possible labels from all annotasks in the dataset
    // labels for single annotation tasks can be retrieved by the annotation options
    if (!isAnnotaskReview) reloadPossibleDatasetLabels()
  }, [])

  useEffect(() => {
    // use getPossibleLabels for datasets
    if (
      isAnnotaskReview ||
      possibleDatasetLabels === undefined ||
      possibleDatasetLabels.length === 0
    )
      return
    setPossibleImageLabels(possibleDatasetLabels)
  }, [possibleDatasetLabels])

  useEffect(() => {
    // use annotask options -> possible labels for single annotation tasks
    if (
      !isAnnotaskReview ||
      possibleAnnotaskLabels === undefined ||
      possibleAnnotaskLabels.length === 0
    )
      return
    setPossibleImageLabels(possibleAnnotaskLabels)
  }, [possibleAnnotaskLabels])

  useEffect(() => {
    if (possibleImageLabels === undefined || possibleImageLabels.length === 0) return

    // activate all labels by default
    const allLabelIds: number[] = []
    possibleImageLabels.forEach((label) => allLabelIds.push(label.id))
    setSelectedFilterLabels(allLabelIds)
  }, [possibleImageLabels])

  useEffect(() => {
    if (searchResults === undefined) return
    setTableData(searchResults)
    const imageResultList: ImageSearchResult[] = searchResults.map((result) => {
      const newResult: ImageSearchResult = {
        imageId: result.imageId,
        annotaskId: result.annotationId,
      }
      return newResult
    })

    onSearchResult(imageResultList)
  }, [searchResults])

  type ColumnShape = {
    imageId: number
    imageName: string
    annotationId: number
    annotationName: string
  }

  const columnHelper = createColumnHelper<ColumnShape>()

  const columns = [
    columnHelper.accessor('imageId', {
      header: 'Image ID',
    }),
    columnHelper.accessor('imageName', {
      header: 'Image name',
      cell: (props) => {
        return (
          <div
            style={{
              width: '320px', // width constraint
              whiteSpace: 'normal', // Allow wrapping
              wordBreak: 'break-all', // Force long strings to break
              overflowWrap: 'break-word', // Backup for compatibility
            }}
          >
            {/* <div className="w-72 whitespace-normal break-all"> */}
            {props.row.original.imageName}
          </div>
        )
      },
    }),
    columnHelper.accessor('annotationId', {
      header: 'AnnoTask ID',
    }),
    columnHelper.accessor('annotationName', {
      header: 'AnnoTask Name',
    }),
    columnHelper.display({
      id: 'chooseImage',
      header: () => 'Choose Image',
      cell: (props) => {
        const isCurrentImage = props.row.original.imageId === currentImageId
        if (isCurrentImage) {
          return (
            <span
              title="You are already on this image"
              style={{ cursor: 'not-allowed', display: 'inline-block' }}
            >
              <CoreIconButton
                icon={faArrowRight}
                color="primary"
                onClick={() => {}}
                disabled={true}
                style={{ pointerEvents: 'none' }}
              />
            </span>
          )
        }
        return (
          <CoreIconButton
            icon={faArrowRight}
            color="primary"
            // isOutline={false}
            onClick={() => {
              setIsVisible(false)
              onChooseImage(props.row.original.imageId)
            }}
            disabled={false}
          />
        )
      },
    }),
  ]

  const table = useReactTable({
    data: tableData,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
  })

  const getContrastColor = (hexColor) => {
    hexColor = hexColor.replace('#', '')

    const r = parseInt(hexColor.substring(0, 2), 16)
    const g = parseInt(hexColor.substring(2, 4), 16)
    const b = parseInt(hexColor.substring(4, 6), 16)

    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255

    return luminance > 0.5 ? '#000000' : '#ffffff'
  }

  const toggleSelectLabel = (labelId) => {
    // copy list
    const _selectedFilterLabels = selectedFilterLabels.slice()

    if (_selectedFilterLabels.includes(labelId)) {
      // remove item from list
      const index = _selectedFilterLabels.indexOf(labelId)
      if (index > -1) _selectedFilterLabels.splice(index, 1)
    } else {
      _selectedFilterLabels.push(labelId)
    }

    setSelectedFilterLabels(_selectedFilterLabels)
  }

  const visibleLabels = possibleImageLabels.filter((label) =>
    label.name.toLowerCase().includes(labelFilter.toLowerCase()),
  )

  const visibleLabelIds = visibleLabels.map((label) => label.id)
  const allSelected =
    visibleLabelIds.length > 0 &&
    visibleLabelIds.every((id) => selectedFilterLabels.includes(id))

  const renderPossibleLabels = () => {
    if (possibleImageLabels.length === 0) return null
    if (visibleLabels.length === 0) {
      return <span style={{ color: '#95a5a6' }}>No labels match '{labelFilter}'</span>
    }
    return visibleLabels.map((label) => {
      const labelColor = selectedFilterLabels.includes(label.id)
        ? label.color || '#50b897'
        : '#95a5a6'
      return (
        <TagLabel
          key={label.id}
          name={label.name}
          color={labelColor}
          triangleSize={0}
          onClick={() => toggleSelectLabel(label.id)}
          style={{
            color: getContrastColor(labelColor),
            flexShrink: 0,
            borderRadius: '16px',
            padding: '0 1rem',
          }}
        />
      )
    })
  }

  const renderFoundAnnotations = () => {
    if (tableData.length === 0) {
      // don't show the "no images found" when the user did not do a search before
      if (isFirstSearch) return null

      return (
        <CRow>
          <CCol sm="2"><b>Results:</b></CCol>
          <CCol md="6">No images found</CCol>
        </CRow>
      )
    }

    return (
      <CRow>
        <CCol sm="2"><b>Results:</b></CCol>
        <CCol xs="12">
          <div style={{ marginTop: '25px' }}></div>
          <BaseContainer>
            <CoreDataTable tableData={tableData} columns={columns} />
          </BaseContainer>
        </CCol>
      </CRow>
    )
  }

  return (
    <BaseModal
      title="Search Annotation"
      isOpen={isVisible}
      size="xl"
      onClosed={() => {
        setIsVisible(false)
      }}
    >
      <CModalBody>
        <CRow>
          <CCol sm="2"><b>Image name:</b></CCol>
          <CCol sm="7">
            <CFormInput
              type="text"
              value={enteredSearch}
              onChange={(e) => setEnteredSearch(e.target.value)}
            />
          </CCol>
        </CRow>
        <div>&nbsp;</div>
        <CRow>
          <CCol sm="2">
            <b>Filter Labels:</b>
            <div style={{ fontSize: 12, color: '#95a5a6' }}>
              {selectedFilterLabels.length}/{possibleImageLabels.length} selected
            </div>
          </CCol>
          <CCol sm="7">
            <CInputGroup size="sm">
              <CInputGroupText>
                <FontAwesomeIcon icon={faSearch} />
              </CInputGroupText>
              <CFormInput
                size="lg"
                type="search"
                autoFocus
                style={{ width: 180, marginLeft: 0 }}
                placeholder="Search labels..."
                value={labelFilter}
                onChange={(e) => {
                  setLabelFilter(e.target.value)
                }}
              />
            </CInputGroup>
            <div style={{ display: 'flex', alignItems: 'flex-start', marginTop: 5 }}>
              <div
                ref={setChipsNode}
                style={{
                  minWidth: 0,
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: labelDense ? 'space-between' : 'flex-start',
                  flexWrap: labelsExpanded ? 'wrap' : 'nowrap',
                  rowGap: 5,
                  columnGap: 5,
                  overflow: labelsExpanded ? 'visible' : 'hidden',
                }}
              >
                {renderPossibleLabels()}
              </div>
              {(labelsOverflow || labelsExpanded) && (
                <CoreIconButton
                  color="info"
                  size="sm"
                  icon={faEllipsis}
                  isOutline={false}
                  toolTip={labelsExpanded ? 'Collapse labels' : 'Expand labels'}
                  onClick={() => setLabelsExpanded(!labelsExpanded)}
                  style={{ flexShrink: 0, marginLeft: 5 }}
                />
              )}
            </div>
          </CCol>
        </CRow>
        <CRow className="justify-content-start">
          <CCol sm="2">&nbsp;</CCol>
          <CCol sm="auto">
            <CoreIconButton
              color="info"
              icon={allSelected ? faSquareCheck : faSquare}
              text={allSelected ? 'Deselect Shown' : 'Select Shown'}
              onClick={() => {
                setSelectedFilterLabels(
                  allSelected
                    ? selectedFilterLabels.filter((id) => !visibleLabelIds.includes(id))
                    : [...new Set([...selectedFilterLabels, ...visibleLabelIds])],
                )
              }}
              style={{ marginTop: '15px' }}
            />
          </CCol>
          <CCol sm="2">
            <CoreIconButton
              // isOutline={false}
              color="primary"
              icon={faSearch}
              text="Search"
              onClick={() => {
                setIsFirstSearch(false)
                doSearch({
                  id,
                  query: enteredSearch,
                  selectedFilterLabels,
                })
              }}
              style={{ marginTop: '15px' }}
            />
          </CCol>
        </CRow>
        <div style={{ marginTop: '25px' }}>&nbsp;</div>
        {renderFoundAnnotations()}
      </CModalBody>
    </BaseModal>
  )
}

export default SIAImageSearchModal
