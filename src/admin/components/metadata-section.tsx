import { ArrowUpRightOnBox } from "@medusajs/icons";
import { Badge, Container, Heading, IconButton } from "@medusajs/ui";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

type Props = {
  metadata?: Record<string, unknown> | null;
};

// The dashboard's MetadataSection, which @medusajs/dashboard does not export.
export const MetadataSection = ({ metadata }: Props) => {
  const { t } = useTranslation();
  const count = metadata ? Object.keys(metadata).length : 0;

  return (
    <Container className="flex items-center justify-between">
      <div className="flex items-center gap-x-3">
        <Heading level="h2">{t("metadata.header")}</Heading>
        <Badge size="2xsmall" rounded="full">
          {t("metadata.numberOfKeys", { count })}
        </Badge>
      </div>
      <IconButton
        size="small"
        variant="transparent"
        className="text-ui-fg-muted hover:text-ui-fg-subtle"
        asChild
      >
        <Link to="metadata/edit">
          <ArrowUpRightOnBox />
        </Link>
      </IconButton>
    </Container>
  );
};
