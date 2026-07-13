const CREATE_PRODUCT = `
mutation ProductCreate($product: ProductCreateInput!) {
  productCreate(product: $product) {
    product {
      id
      title

      options {
        id
        name
        optionValues {
          id
          name
        }
      }

      variants(first: 10) {
        nodes {
          id
          title
        }
      }
    }

    userErrors {
      field
      message
    }
  }
}
`;

const CREATE_VARIANTS = `
mutation CreateVariants(
  $productId: ID!,
  $variants: [ProductVariantsBulkInput!]!
) {

  productVariantsBulkCreate(
    productId: $productId,
    variants: $variants
  ) {

    productVariants {
      id
      title
      price
    }

    userErrors {
      field
      message
    }

  }

}
`;

const STAGED_UPLOAD = `
mutation stagedUploadsCreate($input: [StagedUploadInput!]!) {

  stagedUploadsCreate(input: $input) {

    stagedTargets {

      url

      resourceUrl

      parameters {

        name
        value

      }

    }

    userErrors {

      field
      message

    }

  }

}
`;

const ATTACH_MEDIA = `
mutation productCreateMedia(
  $productId: ID!,
  $media: [CreateMediaInput!]!
) {

  productCreateMedia(
    productId: $productId,
    media: $media
  ) {

    media {

      ... on MediaImage {

        id

        image {

          url

        }

      }

    }

    mediaUserErrors {

      field
      message

    }

  }

}
`;

const PUBLISH_PRODUCT = `
mutation publishablePublish(
  $id: ID!,
  $input: [PublicationInput!]!
) {

  publishablePublish(
    id: $id,
    input: $input
  ) {

    publishable {

      publishedOnCurrentPublication

    }

    userErrors {

      field
      message

    }

  }

}
`;

const DELETE_VARIANTS = `
mutation DeleteVariants($productId: ID!, $variantsIds: [ID!]!) {
  productVariantsBulkDelete(
    productId: $productId,
    variantsIds: $variantsIds
  ) {
    product {
      id
    }
    userErrors {
      field
      message
    }
  }
}
`;
const GET_VARIANTS = `
query GetVariants($id: ID!) {

  product(id: $id) {

    variants(first: 100) {

      nodes {

        id
        title

        inventoryItem {
          id
        }

      }

    }

  }

}
`;

const UPDATE_VARIANTS = `
mutation UpdateVariants(
$productId:ID!,
$variants:[ProductVariantsBulkInput!]!
){

productVariantsBulkUpdate(

productId:$productId,

variants:$variants

){

productVariants{

id
title
price
sku

}

userErrors{

field
message

}

}

}
`;

const GET_LOCATIONS = `
query GetLocations {

  locations(first: 10) {

    nodes {

      id
      name

    }

  }

}
`;

const SET_INVENTORY = `
mutation InventorySetQuantities(
  $input: InventorySetQuantitiesInput!
) {

  inventorySetQuantities(
    input: $input
  ) {

    inventoryAdjustmentGroup {
      id
    }

    userErrors {
      field
      message
    }

  }

}
`;

const ACTIVATE_INVENTORY = `
mutation InventoryActivate(
  $inventoryItemId: ID!,
  $locationId: ID!
) {

  inventoryActivate(
    inventoryItemId: $inventoryItemId,
    locationId: $locationId
  ) {

    inventoryLevel {
      id
    }

    userErrors {
      field
      message
    }

  }

}
`;

const GET_TRANSLATABLE_RESOURCE = `
query GetTranslatableResource($resourceId: ID!) {

  translatableResource(
    resourceId: $resourceId
  ) {

    translatableContent {

      key

      value

      digest

      locale

    }

  }

}
`;

const REGISTER_TRANSLATIONS = `
mutation RegisterTranslations(
  $resourceId: ID!,
  $translations: [TranslationInput!]!
) {

  translationsRegister(
    resourceId: $resourceId,
    translations: $translations
  ) {

    translations {

      key
      locale
      value

    }

    userErrors {

      field
      message

    }

  }

}
`;

const ENABLE_INVENTORY_TRACKING = `
mutation InventoryItemUpdate($id: ID!, $input: InventoryItemInput!) {
  inventoryItemUpdate(id: $id, input: $input) {
    inventoryItem {
      id
      tracked
    }
    userErrors {
      field
      message
    }
  }
}
`;

const GET_SHOPIFY_PRODUCTS = `
query GetShopifyProducts {
  products(first: 50, sortKey: CREATED_AT, reverse: true) {
    nodes {
      id
      title
      images(first: 1) {
        nodes {
          url
        }
      }
      variants(first: 10) {
        nodes {
          price
          title
          sku
        }
      }
    }
  }
}
`;

module.exports = {
  CREATE_PRODUCT,
  CREATE_VARIANTS,
  GET_VARIANTS,
  UPDATE_VARIANTS,
  GET_TRANSLATABLE_RESOURCE,
  REGISTER_TRANSLATIONS,
  GET_LOCATIONS,
  SET_INVENTORY,
  ACTIVATE_INVENTORY,
  ENABLE_INVENTORY_TRACKING,
  STAGED_UPLOAD,
  ATTACH_MEDIA,
  PUBLISH_PRODUCT,
  GET_SHOPIFY_PRODUCTS
};