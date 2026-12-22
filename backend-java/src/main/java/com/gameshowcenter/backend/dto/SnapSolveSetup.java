package com.gameshowcenter.backend.dto;

import lombok.Data;
import lombok.EqualsAndHashCode;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Data
@EqualsAndHashCode(callSuper = true)
public class SnapSolveSetup extends GameSetup {

    private int roundsPerPlayer = 2;
    private List<String> selectedFilters;
    private List<MediaItemDTO> mediaPool;

    @Data
    public static class MediaItemDTO {
        private String image;
        private String text;
    }

    @Override
    public void validate(int numPlayers) {
        if (roundsPerPlayer < 1) {
            throw new IllegalArgumentException("Snap Solve: Rounds per player must be at least 1.");
        }

        if (selectedFilters == null || selectedFilters.isEmpty()) {
            throw new IllegalArgumentException("Snap Solve: At least one distortion filter must be selected.");
        }

        int required = numPlayers * roundsPerPlayer;
        if (mediaPool == null || mediaPool.size() < required) {
            int actual = mediaPool != null ? mediaPool.size() : 0;
            throw new IllegalArgumentException(
                "Snap Solve: At least " + required + " media entries required in pool (" +
                numPlayers + " player(s) × " + roundsPerPlayer + " round(s)), but only " + actual + " provided."
            );
        }

        Set<String> seenTexts = new HashSet<>();
        for (int i = 0; i < mediaPool.size(); i++) {
            MediaItemDTO item = mediaPool.get(i);
            if (item == null || item.getImage() == null || item.getImage().trim().isEmpty()) {
                throw new IllegalArgumentException(
                    "Snap Solve: Entry #" + (i + 1) + " is missing an image."
                );
            }
            if (item.getText() == null || item.getText().trim().isEmpty()) {
                throw new IllegalArgumentException(
                    "Snap Solve: Image #" + (i + 1) + " is missing its identifying text (answer)."
                );
            }
            String normalizedText = item.getText().trim().toLowerCase();
            if (!seenTexts.add(normalizedText)) {
                throw new IllegalArgumentException(
                    "Snap Solve: Duplicate text '" + item.getText().trim() + "' detected. Two images cannot have the same identifying text."
                );
            }
        }
    }
}
