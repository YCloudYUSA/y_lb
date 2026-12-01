<?php

namespace Drupal\y_lb\Plugin\Block;

use Drupal\Component\Utility\DeprecationHelper;
use Drupal\Core\Block\BlockBase;
use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Extension\ThemeSettingsProvider;
use Drupal\Core\Plugin\ContainerFactoryPluginInterface;
use Drupal\Core\Url;
use Symfony\Component\DependencyInjection\ContainerInterface;

/**
 * Provides the Search Bar block.
 *
 * @Block(
 *   id = "ws_search_bar",
 *   admin_label = @Translation("Search Bar Block"),
 *   category = @Translation("Common blocks")
 * )
 */
class SearchBarBlock extends BlockBase implements ContainerFactoryPluginInterface {

  /**
   * Contains the configuration object factory.
   *
   * @var \Drupal\Core\Config\ConfigFactoryInterface
   */
  protected $configFactory;

  /**
   * Constructs a new WebsiteNameBlock instance.
   *
   * @param array $configuration
   *   The plugin configuration, i.e. an array with configuration values keyed
   *   by configuration option name. The special key 'context' may be used to
   *   initialize the defined contexts by setting it to an array of context
   *   values keyed by context names.
   * @param string $plugin_id
   *   The plugin_id for the plugin instance.
   * @param mixed $plugin_definition
   *   The plugin implementation definition.
   * @param \Drupal\Core\Config\ConfigFactoryInterface $config_factory
   *   The factory for configuration objects.
   */
  public function __construct(array $configuration, $plugin_id, $plugin_definition, ConfigFactoryInterface $config_factory) {
    parent::__construct($configuration, $plugin_id, $plugin_definition);
    $this->configFactory = $config_factory;
  }

  /**
   * {@inheritdoc}
   */
  public static function create(ContainerInterface $container, array $configuration, $plugin_id, $plugin_definition) {
    return new static(
      $configuration,
      $plugin_id,
      $plugin_definition,
      $container->get('config.factory')
    );
  }

  /**
   * {@inheritdoc}
   */
  public function build() {

    $build['#display_search'] = self::getThemeSetting('display_search_form');
    $build['#search_key'] = self::getThemeSetting('search_query_key');
    $search_alias = 'internal:/' . self::getThemeSetting('search_page_alias');
    $build['#search_results_path'] = Url::fromUri($search_alias)->toString();

    return $build;
  }

  /**
   * Reads a setting of the active theme.
   *
   * Static, so the constructor stays as it is.
   *
   * @param string $name
   *   The setting name.
   *
   * @return mixed
   *   The setting value.
   */
  private static function getThemeSetting(string $name): mixed {
    // The service is new in 11.3; theme_get_setting() is still there before it.
    return DeprecationHelper::backwardsCompatibleCall(
      \Drupal::VERSION,
      '11.3.0',
      fn () => \Drupal::service(ThemeSettingsProvider::class)->getSetting($name),
      fn () => theme_get_setting($name),
    );
  }

}
