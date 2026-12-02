import axios from 'axios'
import { useMutation, useQuery } from 'react-query'
import { API_URL } from '../../lost_settings'
import { showError } from '../../components/Notification'
import {
  EditAnnotationData,
  EditAnnotationResponse,
  ImageData,
  ImageLabelData,
} from '../sia'
import type { ImageJunkData } from '../sia'
import { LegacyAnnotationResponse } from '../../containers/Annotation/SIA/legacyHelper'
import { Label } from 'lost-sia'

export type SiaDatasetResponse = {
  image: ImageData
  annotations: LegacyAnnotationResponse
  current_annotask_idx: number
}

type DatasetImageSwitchData = {
  direction: 'first' | 'next' | 'prev' | 'specificImage' | 'current'
  imageAnnoId: number | null
  iteration: number | null | undefined
}

export type ReviewData = {
  isAnnotaskReview: boolean
  taskId: number
  data: DatasetImageSwitchData
}

export const useReview = (annotationRequestData: ReviewData) => {
  return useQuery(
    ['getsiareviewannos', annotationRequestData],
    () => {
      const { isAnnotaskReview, taskId, data } = annotationRequestData
      const reviewType: string = isAnnotaskReview ? 'annotasks' : 'datasets'

      return axios
        .post(`${API_URL}/${reviewType}/${taskId}/review`, data)
        .then((res): SiaDatasetResponse => res.data)
    },
    {
      // only fetch when annotationRequestData is available
      // request will automatically refetch when value changes
      enabled: !!annotationRequestData,
      refetchOnWindowFocus: false,
      cacheTime: 0,
      staleTime: 0,
      // fail fast instead of retrying — the review page shows an error state
      retry: false,
      onError: (error: any) => {
        const detail = error?.response?.data
        showError(
          typeof detail === 'string' && detail
            ? `Review navigation failed: ${detail}`
            : 'Review navigation failed.',
        )
      },
    },
  )
}

export type ReviewImageListItem = {
  imageId: number
  number: number
  total: number
  isJunk: boolean
  imageName: string
}

export const useGetReviewImageList = (annotaskId: number | undefined) => {
  return useQuery<ReviewImageListItem[]>(
    ['reviewimagelist', annotaskId],
    () =>
      axios
        .get(`${API_URL}/annotasks/${annotaskId}/review/images`, {
          params: { annotated_only: true },
        })
        .then((res) => {
          // console.log('review/images response:', res.data)
          const images: { imageId: number; imageName?: string; isJunk?: boolean }[] = res.data.images ?? []
          const total = images.length

          return images.map((img, i) => ({
            imageId: img.imageId,
            number: i + 1,
            total,
            isJunk: !!img.isJunk,
            imageName: img.imageName ?? '',
          }))
        }),
    {
      enabled: annotaskId !== undefined && annotaskId > 0,
      refetchOnWindowFocus: true,
      staleTime: 0,
    },
  )
}

export type DatasetReviewImageListItem = {
  imageId: number
  number: number
  total: number
  isJunk: boolean
  imageName: string
  annotaskId: number
  annotaskName: string
}

export const useGetDatasetReviewImageList = (datasetId: number | undefined) => {
  return useQuery<DatasetReviewImageListItem[]>(
    ['datasetreviewimagelist', datasetId],
    () =>
      axios
        .get(`${API_URL}/datasets/${datasetId}/review/images`, {
          params: { annotated_only: true },
        })
        .then((res) => {
          const images: {
            imageId: number
            imageName?: string
            isJunk?: boolean
            annotationId?: number
            annotationName?: string
          }[] = res.data.images ?? []
          const total = images.length

          return images.map((img, i) => ({
            imageId: img.imageId,
            number: i + 1,
            total,
            isJunk: !!img.isJunk,
            imageName: img.imageName ?? '',
            annotaskId: img.annotationId ?? -1,
            annotaskName: img.annotationName ?? '',
          }))
        }),
    {
      enabled: datasetId !== undefined && datasetId > 0,
      refetchOnWindowFocus: true,
      staleTime: 0,
    },
  )
}

export const useReviewOptions = () => {
  return useMutation((annotaskId) => {
    return axios
      .get(`${API_URL}/annotasks/${annotaskId}/review/options`)
      .then((res) => res.data)
  })
}

export const useGetImage = () => {
  return useMutation((imageId) => {
    const data = {
      type: 'imageBased',
      id: imageId,
    }

    return axios
      .get(
        `${API_URL}/data/image/${data['id']}?addContext=${data['addContext']}&drawAnno=${data['drawAnno']}&type=${data['type']}`,
      )
      .then((res) => res.data)
  })
}

export const useCreateAnnotation = (options?: { onSuccess?: (response: EditAnnotationResponse) => void }) => {
  return useMutation(
    ({ annoTaskId, annotation, imageEditData }: EditAnnotationData) => {
      const requestData = {
        action: 'annoCreated',
        anno: annotation,
        img: imageEditData,
      }

      return axios
        .patch(API_URL + `/annotasks/${annoTaskId}/annotation`, requestData)
        .then((res): EditAnnotationResponse => res.data)
    },
    {
      onError: () => showError('Failed to save annotation.'),
      // Hook-level onSuccess fires for every mutation regardless of how many are
      // in-flight simultaneously. Call-site onSuccess (mutate second arg) only fires
      // for the "last" active mutation in React Query v3 — unreliable for rapid creates.
      onSuccess: options?.onSuccess,
    },
  )
}

export const useEditAnnotation = () => {
  return useMutation(
    ({ annoTaskId, annotation, imageEditData }: EditAnnotationData) => {
      const requestData = {
        action: 'annoEdited',
        anno: annotation,
        img: imageEditData,
      }

      return axios
        .patch(API_URL + `/annotasks/${annoTaskId}/annotation`, requestData)
        .then((res): EditAnnotationResponse => res.data)
    },
    {
      onError: () => showError('Failed to save annotation.'),
    },
  )
}

export const useDeleteAnnotation = () => {
  return useMutation(
    ({ annoTaskId, annotation, imageEditData }: EditAnnotationData) => {
      const requestData = {
        action: 'annoDeleted',
        anno: annotation,
        img: imageEditData,
      }

      return axios
        .patch(API_URL + `/annotasks/${annoTaskId}/annotation`, requestData)
        .then((res): EditAnnotationResponse => res.data)
    },
    {
      onError: () => showError('Failed to delete annotation.'),
    },
  )
}

export type ImageSearchRequestData = {
  id: number
  query: string
  selectedFilterLabels: number[]
}

export const useImageSearch = (isAnnotaskReview) => {
  const reviewType = isAnnotaskReview ? 'annotasks' : 'datasets'

  return useMutation((requestData: ImageSearchRequestData) => {
    // annotaskId task or datasetId (depends on review mode)
    const { id, query, selectedFilterLabels } = requestData

    return axios
      .get(
        `${API_URL}/${reviewType}/${id}/review/images?filter=${query}&labels=${selectedFilterLabels}&annotated_only=true`,
      )
      .then((res) => {
        if (res.status !== 200 || res.data === undefined) return []
        return res.data.images
      })
  })
}

const useGetPossibleLabels = (annoTaskId: number) => {
  return useQuery(
    ['getsiaReviewPossibleLabels', annoTaskId],
    () =>
      axios
        .get(`${API_URL}/annotasks/${annoTaskId}/review/labels`)
        .then((res): Label[] => res.data.labels),
    {
      refetchOnWindowFocus: false,
      enabled: !!annoTaskId && annoTaskId > 0,
    },
  )
}

export const useGetDatasetPossibleLabels = (datasetId) => {
  return useQuery(
    ['useGetPossibleLabels'],
    () =>
      axios
        .get(`${API_URL}/datasets/${datasetId}/review/possibleLabels`)
        .then((res): Label[] => res.data),
    {
      refetchOnWindowFocus: false,
      enabled: false,
    },
  )
}

export const useUpdateImageLabel = () => {
  return useMutation(
    ({
      imageEditData,
      annoTaskId,
    }: {
      imageEditData: ImageLabelData
      annoTaskId: number
    }) => {
      const requestData = {
        action: 'imgLabelUpdate',
        img: imageEditData,
      }
      return axios
        .put(API_URL + `/pipeline/element/${annoTaskId}/review`, requestData)
        .then((res) => res.data)
    },
    {
      onError: () => showError('Failed to update image label.'),
    },
  )
}

export const useImageJunk = () => {
  return useMutation(
    ({ imageJunkData, annoTaskId }: { imageJunkData: ImageJunkData; annoTaskId: number }) => {
      const requestData = {
        action: 'imgJunkUpdate',
        img: {
          imgId: imageJunkData.imgId,
          annoTime: imageJunkData.annoTime,
          isJunk: imageJunkData.isJunk,
          imgLabelChanged: false, // required: SiaUpdate._update_img_labels reads it unconditionally
        },
      }

      return axios
        .put(API_URL + `/pipeline/element/${annoTaskId}/review`, requestData)
        .then((res) => res.data)
    },
    {
      onError: () => showError('Failed to update junk status.'),
    },
  )
}

export const useBulkImageJunk = () => {
  return useMutation(
    ({ imageIds, annoTaskId, isJunk }: { imageIds: number[]; annoTaskId: number; isJunk: boolean }) => {
      const requestData = {
        action: 'imgJunkUpdates',
        imgs: imageIds.map((imgId) => ({ imgId, isJunk})),
      }

      return axios
        .put(API_URL + `/pipeline/element/${annoTaskId}/review`, requestData)
        .then((res) => res.data)
    },
    {
      onError: () => showError('Failed to update junk status.'),
    },
  )
}

export default {
  useCreateAnnotation,
  useEditAnnotation,
  useDeleteAnnotation,
  useGetPossibleLabels,
  useUpdateImageLabel,
  useImageJunk,
}
