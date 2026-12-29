import { CatalogRecord } from '@geonetwork-ui/common/domain/model/record'
import type { ContentType } from 'rdflib/lib/types'
import { BaseConverter, MetadataMapperContext } from '../base.converter'

export class DcatApConverter extends BaseConverter<string> {
  constructor(
    private contentType: ContentType = 'application/rdf+xml',
    ctx: MetadataMapperContext = new MetadataMapperContext()
  ) {
    super(ctx)
  }

  async readRecord(document: string): Promise<CatalogRecord> {
    const mapper = await this.loadMapper()
    return mapper.readRecord(document)
  }

  async writeRecord(
    record: CatalogRecord,
    reference?: string
  ): Promise<string> {
    const mapper = await this.loadMapper()
    return mapper.writeRecord(record, reference)
  }

  private async loadMapper() {
    const { DcatApMapper } = await import('./dcat-ap.mapper')
    return new DcatApMapper(this.contentType)
  }
}
